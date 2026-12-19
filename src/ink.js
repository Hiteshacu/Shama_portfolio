import * as T from 'three'

// The alpha channel of the offscreen colour buffer identifies illustrated
// foreground meshes, so their black ink survives the lighter landscape wash.
export function markFigure(root) {
  root.traverse((o) => {
    if (!o.isMesh || o.material.transparent) return
    o.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        '#include <dithering_fragment>\n gl_FragColor.a=0.0;',
      )
    }
  })
}

export function inkPass(renderer, small) {
  const depth = new T.DepthTexture(1, 1, T.UnsignedIntType)
  const target = new T.WebGLRenderTarget(1, 1, { depthTexture: depth, samples: small ? 0 : 2 })
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const geometry = new T.PlaneGeometry(2, 2)
  const mat = new T.ShaderMaterial({
    uniforms: {
      page: { value: target.texture },
      zBuffer: { value: depth },
      px: { value: new T.Vector2() },
      clip: { value: new T.Vector2() },
      portrait: { value: 0 },
      disc: { value: new T.Vector3() },
      pitch: { value: 1 },
    },
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
    varying vec2 v;
    uniform sampler2D page,zBuffer;
    uniform vec2 px,clip;
    uniform float portrait,pitch;
    uniform vec3 disc;
    float noise(vec2 p){
      vec3 p3=fract(vec3(p.xyx)*.1031);
      p3+=dot(p3,p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    float wash(vec2 p){
      vec2 i=floor(p),u=fract(p);
      u=u*u*(3.-2.*u);
      return mix(mix(noise(i),noise(i+vec2(1,0)),u.x),
                 mix(noise(i+vec2(0,1)),noise(i+1.),u.x),u.y);
    }
    float tone(vec3 c){return sqrt(dot(c,vec3(.29,.58,.13)));}
    // Second printing plate. Only strongly chromatic reds (scarf, flags,
    // pennants, the sun) are separated into vermilion; warm stone and
    // terracotta stay on the black plate.
    float spot(vec2 uv){
      vec3 c=texture2D(page,uv).rgb;
      float chroma=c.r-max(c.g,c.b);
      return smoothstep(.04,.13,chroma)*(1.-smoothstep(.1,.24,c.g/max(c.r,.001)));
    }
    float distanceAt(vec2 uv){
      float d=texture2D(zBuffer,uv).r;
      return clip.x/(1.-d*(1.-clip.x/clip.y));
    }
    // Long groups of irregular dry nib strokes. Break at different lengths
    // per line so there isn't a regular screen of dots over the scene.
    float stroke(vec2 p, vec2 angle,float spacing,float tooth) {
      vec2 q=vec2(dot(p,angle),dot(p,vec2(-angle.y,angle.x)));
      float y=(q.y+.31*sin(q.x*.071)+tooth*.54)/spacing;
      float n=floor(y);
      float edge=abs(fract(y)-.5+(noise(vec2(n,31.))-.5)*.24);
      float taper=noise(vec2(n,floor(q.x*.028+noise(vec2(n,11.)))));
      return (1.-smoothstep(.015,.24,edge))*(.29+.71*taper);
    }
    void main(){
      vec2 p=gl_FragCoord.xy/pitch;
      float grain=noise(gl_FragCoord.xy);
      float fiber=wash(p*.17)-.5;
      float bloom=wash(p*.029)-.5;
      float tooth=grain-.5+fiber;
      vec2 uv=v+px*vec2(fiber,grain-.5)*.47;
      vec2 dx=vec2(px.x,0.),dy=vec2(0.,px.y);
      vec4 src=texture2D(page,uv);
      float actor=1.-smoothstep(.1,.92,src.a);
      float lum=tone(src.rgb);
      vec4 values=vec4(tone(texture2D(page,uv-dx).rgb),tone(texture2D(page,uv+dx).rgb),
                       tone(texture2D(page,uv-dy).rgb),tone(texture2D(page,uv+dy).rgb));
      float d=distanceAt(uv);
      vec4 dist=vec4(distanceAt(uv-dx),distanceAt(uv+dx),distanceAt(uv-dy),distanceAt(uv+dy));
      // Second differences of eye distance omit planar slopes and pick out
      // occluding silhouettes, even between equally bright walls.
      vec2 crease=abs(dist.xz+dist.yw-2.*d)/max(.25,d);
      float outline=smoothstep(.012,.082,max(crease.x,crease.y));
      float dark=max(max(values.x,values.y),max(values.z,values.w))-lum;
      float detail=smoothstep(.046,.235,dark+fiber*.032);
      float edge=max(detail*.91,outline*.87);
      // Recover the ink under aerial haze, then thin the lines with distance.
      float depthFog=1.-exp(-.00001681*d*d);
      float level=sqrt(max(.0,lum*lum-.78*depthFog)/max(.25,1.-depthFog));
      level=mix(level,lum,smoothstep(200.,290.,d));
      float shade=1.-smoothstep(.096,.58,level+bloom*.055);
      float hatch=stroke(p,vec2(.56,.83),3.85,tooth);
      float crossHatch=stroke(p,vec2(-.77,.64),4.55,tooth);
      float marks= .69*hatch*smoothstep(.09,.86,shade+fiber*.21)
                 +.58*crossHatch*smoothstep(.48,.98,shade+fiber*.3);
      float black=1.-smoothstep(.048,.203,level);
      float fill=.028*shade+.2*shade*shade+.57*black+marks;
      // Preserve the facial drawing, garment folds and dark scarf.
      float figure=1.-smoothstep(.045,.79,lum);
      figure=mix(figure,1.-lum,.34)+.36*marks*smoothstep(.13,.47,lum);
      float ink=mix(fill,figure,actor);
      float contour=edge*(.94+tooth*.19)*mix(1.,.63,actor);
      ink=max(ink,contour);
      // Fine pigment collects on the tooth of uncoated paper.
      float speck=step(.994,grain)*(.4+.5*abs(fiber));
      // The red plate is offset by a fraction of a pixel, like a second
      // pass through the press, and loses ink where the paper tooth is high.
      float red=spot(uv+px*vec2(.8,-.6));
      red*=clamp(1.-.62*smoothstep(.74,1.,tooth+bloom*.3)-.6*speck,0.,1.);
      // Black yields to the red but keeps contours and shadow hatching.
      ink=mix(ink,min(ink,max(contour,.78*black+.42*marks)),red);
      // Aerial perspective: nearer ranges keep more ink than the far ridges.
      ink*=1.-.5*smoothstep(60.,420.,d);
      ink*=1.-.36*smoothstep(420.,900.,d);
      // Distant reds pale out, but the sun on the sky dome keeps full strength.
      red*=1.-.55*smoothstep(90.,300.,d)*(1.-step(.98,d/clip.y));
      vec3 paper=vec3(.989,.978,.957)+.024*tooth+.017*bloom;
      vec3 soot=vec3(.078,.069,.064)+.042*tooth;
      if(portrait>.0){
        vec2 relative=(v-disc.xy)*vec2(px.y/px.x,1.);
        float radius=length(relative)/disc.z;
        float margin=1.-smoothstep(.987,1.005,radius+(.44*grain+fiber)*.009);
        float printLoss=speck+smoothstep(.72,.93,tooth+bloom*.27)*.78+smoothstep(.85,1.,radius)*smoothstep(.54,.95,tooth)*.84;
        float seal=(.93+.07*bloom)*(1.-printLoss)*(1.-.07*hatch);
        float skyline=1.-smoothstep(disc.y-.18,disc.y+.005,v.y);
        // Clear the sky to bare paper, and the upper disc so the sun reads
        // as one flat field of vermilion behind the figure.
        float clean=portrait*(1.-actor);
        float sky=smoothstep(.86,.98,d/clip.y);
        ink*=1.-clean*max(sky,margin*(1.-skyline));
        ink*=1.-clean*margin*.22;
        red=mix(red,seal,clean*margin);
      }
      vec3 vermilion=paper*(vec3(.875,.165,.105)+.035*tooth);
      vec3 printColour=mix(mix(paper,vermilion,clamp(red,0.,1.)),soot,clamp(ink,0.,1.));
      gl_FragColor=vec4(printColour,1.);
    }`,
  })
  const quad = new T.Mesh(geometry, mat)
  quad.frustumCulled = false
  return {
    resize() {
      const w = renderer.domElement.width,
        h = renderer.domElement.height
      target.setSize(w, h)
      mat.uniforms.px.value.set(1 / w, 1 / h)
      mat.uniforms.pitch.value = Math.max(1, renderer.getPixelRatio() * 0.88)
    },
    draw(scene, eye, disc = null) {
      mat.uniforms.clip.value.set(eye.near, eye.far)
      mat.uniforms.portrait.value = disc ? 1 : 0
      if (disc) mat.uniforms.disc.value.copy(disc)
      renderer.setRenderTarget(target)
      renderer.render(scene, eye)
      renderer.setRenderTarget(null)
      renderer.render(quad, camera)
    },
    dispose() {
      target.dispose()
      mat.dispose()
      geometry.dispose()
    },
  }
}
