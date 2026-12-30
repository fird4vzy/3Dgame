import{G as sn,w as ur,p as dr,n as hr,s as cr,h as pr,a as fr,b as an,l as mr,c as gr,d as _r,e as vr}from"./index-BCNYn4SX.js";import{z as Mr,c as xr,V as _,a9 as A,b6 as it,as as U,ar as Te,ao as ln,D as un,e as dn,am as rt,f as Ct,ba as yr,w as wr,bb as Tr,bc as Rr,bd as Re,be as ne,C as $,M as ie,ab as we,a as z,aY as Sr,H as se,h as Ar,aq as Er,bf as hn,at as Ot,bg as Pr,R as Je,b as Ce,ae as si,ay as ai,bh as Ut,bi as li,aB as Lr,az as br,au as Ir,aG as Cr,aH as Or,p as Ur,r as Nr,B as Vr,bj as Fr}from"./three-DuajrGOO.js";import{p as Dr,A as Br,W as cn,C as kr,L as Hr}from"./CharacterFactory-C0r9Y8xq.js";import{POSES as De,CLIP_POSE as Wr}from"./CourierAnimator-Cm4NW366.js";import"./bvh-BZ-gh2UZ.js";/*!
 * @pixiv/three-vrm v3.5.5
 * VRM file loader for three.js.
 *
 * Copyright (c) 2019-2026 pixiv Inc.
 * @pixiv/three-vrm is distributed under MIT License
 * https://github.com/pixiv/three-vrm/blob/release/LICENSE
 */var Be=(t,e,n)=>new Promise((i,r)=>{var o=a=>{try{l(n.next(a))}catch(u){r(u)}},s=a=>{try{l(n.throw(a))}catch(u){r(u)}},l=a=>a.done?i(a.value):Promise.resolve(a.value).then(o,s);l((n=n.apply(t,e)).next())}),C=(t,e,n)=>new Promise((i,r)=>{var o=a=>{try{l(n.next(a))}catch(u){r(u)}},s=a=>{try{l(n.throw(a))}catch(u){r(u)}},l=a=>a.done?i(a.value):Promise.resolve(a.value).then(o,s);l((n=n.apply(t,e)).next())}),pn=class extends we{constructor(t){super(),this.weight=0,this.isBinary=!1,this.overrideBlink="none",this.overrideLookAt="none",this.overrideMouth="none",this._binds=[],this.name=`VRMExpression_${t}`,this.expressionName=t,this.type="VRMExpression",this.visible=!1}get binds(){return this._binds}get overrideBlinkAmount(){return this.overrideBlink==="block"?0<this.outputWeight?1:0:this.overrideBlink==="blend"?this.outputWeight:0}get overrideLookAtAmount(){return this.overrideLookAt==="block"?0<this.outputWeight?1:0:this.overrideLookAt==="blend"?this.outputWeight:0}get overrideMouthAmount(){return this.overrideMouth==="block"?0<this.outputWeight?1:0:this.overrideMouth==="blend"?this.outputWeight:0}get outputWeight(){return this.isBinary?this.weight>.5?1:0:this.weight}addBind(t){this._binds.push(t)}deleteBind(t){const e=this._binds.indexOf(t);e>=0&&this._binds.splice(e,1)}applyWeight(t){var e;let n=this.outputWeight;n*=(e=t?.multiplier)!=null?e:1,this.isBinary&&n<1&&(n=0),this._binds.forEach(i=>i.applyWeight(n))}clearAppliedWeight(){this._binds.forEach(t=>t.clearAppliedWeight())}};function ui(t,e,n){var i,r;const o=t.parser.json,s=(i=o.nodes)==null?void 0:i[e];if(s==null)return console.warn(`extractPrimitivesInternal: Attempt to use nodes[${e}] of glTF but the node doesn't exist`),null;const l=s.mesh;if(l==null)return null;const a=(r=o.meshes)==null?void 0:r[l];if(a==null)return console.warn(`extractPrimitivesInternal: Attempt to use meshes[${l}] of glTF but the mesh doesn't exist`),null;const u=a.primitives.length,d=[];return n.traverse(h=>{d.length<u&&h.isMesh&&d.push(h)}),d}function fn(t,e){return C(this,null,function*(){const n=yield t.parser.getDependency("node",e);return ui(t,e,n)})}function mn(t){return C(this,null,function*(){const e=yield t.parser.getDependencies("node"),n=new Map;return e.forEach((i,r)=>{const o=ui(t,r,i);o!=null&&n.set(r,o)}),n})}var At={Aa:"aa",Ih:"ih",Ou:"ou",Ee:"ee",Oh:"oh",Blink:"blink",Happy:"happy",Angry:"angry",Sad:"sad",Relaxed:"relaxed",LookUp:"lookUp",Surprised:"surprised",LookDown:"lookDown",LookLeft:"lookLeft",LookRight:"lookRight",BlinkLeft:"blinkLeft",BlinkRight:"blinkRight",Neutral:"neutral"};function di(t){return Math.max(Math.min(t,1),0)}var gn=class hi{constructor(){this.blinkExpressionNames=["blink","blinkLeft","blinkRight"],this.lookAtExpressionNames=["lookLeft","lookRight","lookUp","lookDown"],this.mouthExpressionNames=["aa","ee","ih","oh","ou"],this._expressions=[],this._expressionMap={}}get expressions(){return this._expressions.concat()}get expressionMap(){return Object.assign({},this._expressionMap)}get presetExpressionMap(){const e={},n=new Set(Object.values(At));return Object.entries(this._expressionMap).forEach(([i,r])=>{n.has(i)&&(e[i]=r)}),e}get customExpressionMap(){const e={},n=new Set(Object.values(At));return Object.entries(this._expressionMap).forEach(([i,r])=>{n.has(i)||(e[i]=r)}),e}copy(e){return this._expressions.concat().forEach(i=>{this.unregisterExpression(i)}),e._expressions.forEach(i=>{this.registerExpression(i)}),this.blinkExpressionNames=e.blinkExpressionNames.concat(),this.lookAtExpressionNames=e.lookAtExpressionNames.concat(),this.mouthExpressionNames=e.mouthExpressionNames.concat(),this}clone(){return new hi().copy(this)}getExpression(e){var n;return(n=this._expressionMap[e])!=null?n:null}registerExpression(e){this._expressions.push(e),this._expressionMap[e.expressionName]=e}unregisterExpression(e){const n=this._expressions.indexOf(e);n===-1&&console.warn("VRMExpressionManager: The specified expressions is not registered"),this._expressions.splice(n,1),delete this._expressionMap[e.expressionName]}getValue(e){var n;const i=this.getExpression(e);return(n=i?.weight)!=null?n:null}setValue(e,n){const i=this.getExpression(e);i&&(i.weight=di(n))}resetValues(){this._expressions.forEach(e=>{e.weight=0})}getExpressionTrackName(e){const n=this.getExpression(e);return n?`${n.name}.weight`:null}update(){const e=this._calculateWeightMultipliers();this._expressions.forEach(n=>{n.clearAppliedWeight()}),this._expressions.forEach(n=>{let i=1;const r=n.expressionName;this.blinkExpressionNames.indexOf(r)!==-1&&(i*=e.blink),this.lookAtExpressionNames.indexOf(r)!==-1&&(i*=e.lookAt),this.mouthExpressionNames.indexOf(r)!==-1&&(i*=e.mouth),n.applyWeight({multiplier:i})})}_calculateWeightMultipliers(){let e=1,n=1,i=1;return this._expressions.forEach(r=>{e-=r.overrideBlinkAmount,n-=r.overrideLookAtAmount,i-=r.overrideMouthAmount}),e=Math.max(0,e),n=Math.max(0,n),i=Math.max(0,i),{blink:e,lookAt:n,mouth:i}}},Se={Color:"color",EmissionColor:"emissionColor",ShadeColor:"shadeColor",RimColor:"rimColor",OutlineColor:"outlineColor"},zr={_Color:Se.Color,_EmissionColor:Se.EmissionColor,_ShadeColor:Se.ShadeColor,_RimColor:Se.RimColor,_OutlineColor:Se.OutlineColor},jr=new $,ci=class pi{constructor({material:e,type:n,targetValue:i,targetAlpha:r}){this.material=e,this.type=n,this.targetValue=i,this.targetAlpha=r??1;const o=this._initColorBindState(),s=this._initAlphaBindState();this._state={color:o,alpha:s}}applyWeight(e){const{color:n,alpha:i}=this._state;if(n!=null){const{propertyName:r,deltaValue:o}=n,s=this.material[r];s?.add(jr.copy(o).multiplyScalar(e))}if(i!=null){const{propertyName:r,deltaValue:o}=i;this.material[r]!=null&&(this.material[r]+=o*e)}}clearAppliedWeight(){const{color:e,alpha:n}=this._state;if(e!=null){const{propertyName:i,initialValue:r}=e,o=this.material[i];o?.copy(r)}if(n!=null){const{propertyName:i,initialValue:r}=n;this.material[i]!=null&&(this.material[i]=r)}}_initColorBindState(){var e,n,i;const{material:r,type:o,targetValue:s}=this,l=this._getPropertyNameMap(),a=(n=(e=l?.[o])==null?void 0:e[0])!=null?n:null;if(a==null)return console.warn(`Tried to add a material color bind to the material ${(i=r.name)!=null?i:"(no name)"}, the type ${o} but the material or the type is not supported.`),null;const d=r[a].clone(),h=new $(s.r-d.r,s.g-d.g,s.b-d.b);return{propertyName:a,initialValue:d,deltaValue:h}}_initAlphaBindState(){var e,n,i;const{material:r,type:o,targetAlpha:s}=this,l=this._getPropertyNameMap(),a=(n=(e=l?.[o])==null?void 0:e[1])!=null?n:null;if(a==null&&s!==1)return console.warn(`Tried to add a material alpha bind to the material ${(i=r.name)!=null?i:"(no name)"}, the type ${o} but the material or the type does not support alpha.`),null;if(a==null)return null;const u=r[a],d=s-u;return{propertyName:a,initialValue:u,deltaValue:d}}_getPropertyNameMap(){var e,n;return(n=(e=Object.entries(pi._propertyNameMapMap).find(([i])=>this.material[i]===!0))==null?void 0:e[1])!=null?n:null}};ci._propertyNameMapMap={isMeshStandardMaterial:{color:["color","opacity"],emissionColor:["emissive",null]},isMeshBasicMaterial:{color:["color","opacity"]},isMToonMaterial:{color:["color","opacity"],emissionColor:["emissive",null],outlineColor:["outlineColorFactor",null],matcapColor:["matcapFactor",null],rimColor:["parametricRimColorFactor",null],shadeColor:["shadeColorFactor",null]}};var _n=ci,Ke=class{constructor({primitives:t,index:e,weight:n}){this.primitives=t,this.index=e,this.weight=n}applyWeight(t){this.primitives.forEach(e=>{var n;((n=e.morphTargetInfluences)==null?void 0:n[this.index])!=null&&(e.morphTargetInfluences[this.index]+=this.weight*t)})}clearAppliedWeight(){this.primitives.forEach(t=>{var e;((e=t.morphTargetInfluences)==null?void 0:e[this.index])!=null&&(t.morphTargetInfluences[this.index]=0)})}},vn=new Ce,fi=class mi{constructor({material:e,scale:n,offset:i}){var r,o;this.material=e,this.scale=n,this.offset=i;const s=(r=Object.entries(mi._propertyNamesMap).find(([l])=>e[l]===!0))==null?void 0:r[1];s==null?(console.warn(`Tried to add a texture transform bind to the material ${(o=e.name)!=null?o:"(no name)"} but the material is not supported.`),this._properties=[]):(this._properties=[],s.forEach(l=>{var a;const u=(a=e[l])==null?void 0:a.clone();if(!u)return null;e[l]=u;const d=u.offset.clone(),h=u.repeat.clone(),c=i.clone().sub(d),p=n.clone().sub(h);this._properties.push({name:l,initialOffset:d,deltaOffset:c,initialScale:h,deltaScale:p})}))}applyWeight(e){this._properties.forEach(n=>{const i=this.material[n.name];i!==void 0&&(i.offset.add(vn.copy(n.deltaOffset).multiplyScalar(e)),i.repeat.add(vn.copy(n.deltaScale).multiplyScalar(e)))})}clearAppliedWeight(){this._properties.forEach(e=>{const n=this.material[e.name];n!==void 0&&(n.offset.copy(e.initialOffset),n.repeat.copy(e.initialScale))})}};fi._propertyNamesMap={isMeshStandardMaterial:["map","emissiveMap","bumpMap","normalMap","displacementMap","roughnessMap","metalnessMap","alphaMap"],isMeshBasicMaterial:["map","specularMap","alphaMap"],isMToonMaterial:["map","normalMap","emissiveMap","shadeMultiplyTexture","rimMultiplyTexture","outlineWidthMultiplyTexture","uvAnimationMaskTexture"]};var Mn=fi,Xr=new Set(["1.0","1.0-beta"]),gi=class _i{get name(){return"VRMExpressionLoaderPlugin"}constructor(e){this.parser=e}afterRoot(e){return C(this,null,function*(){e.userData.vrmExpressionManager=yield this._import(e)})}_import(e){return C(this,null,function*(){const n=yield this._v1Import(e);if(n)return n;const i=yield this._v0Import(e);return i||null})}_v1Import(e){return C(this,null,function*(){var n,i;const r=this.parser.json;if(!(((n=r.extensionsUsed)==null?void 0:n.indexOf("VRMC_vrm"))!==-1))return null;const s=(i=r.extensions)==null?void 0:i.VRMC_vrm;if(!s)return null;const l=s.specVersion;if(!Xr.has(l))return console.warn(`VRMExpressionLoaderPlugin: Unknown VRMC_vrm specVersion "${l}"`),null;const a=s.expressions;if(!a)return null;const u=new Set(Object.values(At)),d=new Map;a.preset!=null&&Object.entries(a.preset).forEach(([c,p])=>{if(p!=null){if(!u.has(c)){console.warn(`VRMExpressionLoaderPlugin: Unknown preset name "${c}" detected. Ignoring the expression`);return}d.set(c,p)}}),a.custom!=null&&Object.entries(a.custom).forEach(([c,p])=>{if(u.has(c)){console.warn(`VRMExpressionLoaderPlugin: Custom expression cannot have preset name "${c}". Ignoring the expression`);return}d.set(c,p)});const h=new gn;return yield Promise.all(Array.from(d.entries()).map(c=>C(this,[c],function*([p,f]){var m,g,v,M,R,S,y;const w=new pn(p);if(e.scene.add(w),w.isBinary=(m=f.isBinary)!=null?m:!1,w.overrideBlink=(g=f.overrideBlink)!=null?g:"none",w.overrideLookAt=(v=f.overrideLookAt)!=null?v:"none",w.overrideMouth=(M=f.overrideMouth)!=null?M:"none",(R=f.morphTargetBinds)==null||R.forEach(P=>C(this,null,function*(){var T;if(P.node===void 0||P.index===void 0)return;const L=yield fn(e,P.node),x=P.index;if(!L.every(E=>Array.isArray(E.morphTargetInfluences)&&x<E.morphTargetInfluences.length)){console.warn(`VRMExpressionLoaderPlugin: ${f.name} attempts to index morph #${x} but not found.`);return}w.addBind(new Ke({primitives:L,index:x,weight:(T=P.weight)!=null?T:1}))})),f.materialColorBinds||f.textureTransformBinds){const P=[];e.scene.traverse(T=>{const L=T.material;L&&(Array.isArray(L)?P.push(...L):P.push(L))}),(S=f.materialColorBinds)==null||S.forEach(T=>C(this,null,function*(){P.filter(x=>{var E;const b=(E=this.parser.associations.get(x))==null?void 0:E.materials;return T.material===b}).forEach(x=>{w.addBind(new _n({material:x,type:T.type,targetValue:new $().fromArray(T.targetValue),targetAlpha:T.targetValue[3]}))})})),(y=f.textureTransformBinds)==null||y.forEach(T=>C(this,null,function*(){P.filter(x=>{var E;const b=(E=this.parser.associations.get(x))==null?void 0:E.materials;return T.material===b}).forEach(x=>{var E,b;w.addBind(new Mn({material:x,offset:new Ce().fromArray((E=T.offset)!=null?E:[0,0]),scale:new Ce().fromArray((b=T.scale)!=null?b:[1,1])}))})}))}h.registerExpression(w)}))),h})}_v0Import(e){return C(this,null,function*(){var n;const i=this.parser.json,r=(n=i.extensions)==null?void 0:n.VRM;if(!r)return null;const o=r.blendShapeMaster;if(!o)return null;const s=new gn,l=o.blendShapeGroups;if(!l)return s;const a=new Set;return yield Promise.all(l.map(u=>C(this,null,function*(){var d;const h=u.presetName,c=h!=null&&_i.v0v1PresetNameMap[h]||null,p=c??u.name;if(p==null){console.warn("VRMExpressionLoaderPlugin: One of custom expressions has no name. Ignoring the expression");return}if(a.has(p)){console.warn(`VRMExpressionLoaderPlugin: An expression preset ${h} has duplicated entries. Ignoring the expression`);return}a.add(p);const f=new pn(p);e.scene.add(f),f.isBinary=(d=u.isBinary)!=null?d:!1,u.binds&&u.binds.forEach(g=>C(this,null,function*(){var v;if(g.mesh===void 0||g.index===void 0)return;const M=[];if((v=i.nodes)==null||v.forEach((S,y)=>{S.mesh===g.mesh&&M.push(y)}),M.length===0){console.warn(`VRMExpressionLoaderPlugin: ${u.name} attempts to bind a morph target to the mesh #${g.mesh} but the mesh is not found or not used in the scene. Ignoring the bind.`);return}const R=g.index;yield Promise.all(M.map(S=>C(this,null,function*(){var y;const w=yield fn(e,S);if(!w.every(P=>Array.isArray(P.morphTargetInfluences)&&R<P.morphTargetInfluences.length)){console.warn(`VRMExpressionLoaderPlugin: ${u.name} attempts to index ${R}th morph but not found.`);return}f.addBind(new Ke({primitives:w,index:R,weight:.01*((y=g.weight)!=null?y:100)}))})))}));const m=u.materialValues;m&&m.length!==0&&m.forEach(g=>{if(g.materialName===void 0||g.propertyName===void 0||g.targetValue===void 0)return;const v=[];e.scene.traverse(R=>{if(R.material){const S=R.material;Array.isArray(S)?v.push(...S.filter(y=>(y.name===g.materialName||y.name===g.materialName+" (Outline)")&&v.indexOf(y)===-1)):S.name===g.materialName&&v.indexOf(S)===-1&&v.push(S)}});const M=g.propertyName;v.forEach(R=>{if(M==="_MainTex_ST"){const y=new Ce(g.targetValue[0],g.targetValue[1]),w=new Ce(g.targetValue[2],g.targetValue[3]);w.y=1-w.y-y.y,f.addBind(new Mn({material:R,scale:y,offset:w}));return}const S=zr[M];if(S){f.addBind(new _n({material:R,type:S,targetValue:new $().fromArray(g.targetValue),targetAlpha:g.targetValue[3]}));return}console.warn(M+" is not supported")})}),s.registerExpression(f)}))),s})}};gi.v0v1PresetNameMap={a:"aa",e:"ee",i:"ih",o:"oh",u:"ou",blink:"blink",joy:"happy",angry:"angry",sorrow:"sad",fun:"relaxed",lookup:"lookUp",lookdown:"lookDown",lookleft:"lookLeft",lookright:"lookRight",blink_l:"blinkLeft",blink_r:"blinkRight",neutral:"neutral"};var Gr=gi,Nt=class xe{constructor(e,n){this._firstPersonOnlyLayer=xe.DEFAULT_FIRSTPERSON_ONLY_LAYER,this._thirdPersonOnlyLayer=xe.DEFAULT_THIRDPERSON_ONLY_LAYER,this._initializedLayers=!1,this.humanoid=e,this.meshAnnotations=n}copy(e){if(this.humanoid!==e.humanoid)throw new Error("VRMFirstPerson: humanoid must be same in order to copy");return this.meshAnnotations=e.meshAnnotations.map(n=>({meshes:n.meshes.concat(),type:n.type})),this}clone(){return new xe(this.humanoid,this.meshAnnotations).copy(this)}get firstPersonOnlyLayer(){return this._firstPersonOnlyLayer}get thirdPersonOnlyLayer(){return this._thirdPersonOnlyLayer}setup({firstPersonOnlyLayer:e=xe.DEFAULT_FIRSTPERSON_ONLY_LAYER,thirdPersonOnlyLayer:n=xe.DEFAULT_THIRDPERSON_ONLY_LAYER}={}){this._initializedLayers||(this._firstPersonOnlyLayer=e,this._thirdPersonOnlyLayer=n,this.meshAnnotations.forEach(i=>{i.meshes.forEach(r=>{i.type==="firstPersonOnly"?(r.layers.set(this._firstPersonOnlyLayer),r.traverse(o=>o.layers.set(this._firstPersonOnlyLayer))):i.type==="thirdPersonOnly"?(r.layers.set(this._thirdPersonOnlyLayer),r.traverse(o=>o.layers.set(this._thirdPersonOnlyLayer))):i.type==="auto"&&this._createHeadlessModel(r)})}),this._initializedLayers=!0)}_excludeTriangles(e,n,i,r){let o=0;if(n!=null&&n.length>0)for(let s=0;s<e.length;s+=3){const l=e[s],a=e[s+1],u=e[s+2],d=n[l],h=i[l];if(d[0]>0&&r.includes(h[0])||d[1]>0&&r.includes(h[1])||d[2]>0&&r.includes(h[2])||d[3]>0&&r.includes(h[3]))continue;const c=n[a],p=i[a];if(c[0]>0&&r.includes(p[0])||c[1]>0&&r.includes(p[1])||c[2]>0&&r.includes(p[2])||c[3]>0&&r.includes(p[3]))continue;const f=n[u],m=i[u];f[0]>0&&r.includes(m[0])||f[1]>0&&r.includes(m[1])||f[2]>0&&r.includes(m[2])||f[3]>0&&r.includes(m[3])||(e[o++]=l,e[o++]=a,e[o++]=u)}return o}_createErasedMesh(e,n){const i=new Er(e.geometry.clone(),e.material);i.name=`${e.name}(erase)`,i.frustumCulled=e.frustumCulled,i.layers.set(this._firstPersonOnlyLayer);const r=i.geometry,o=r.getAttribute("skinIndex"),s=o instanceof hn?[]:o.array,l=[];for(let m=0;m<s.length;m+=4)l.push([s[m],s[m+1],s[m+2],s[m+3]]);const a=r.getAttribute("skinWeight"),u=a instanceof hn?[]:a.array,d=[];for(let m=0;m<u.length;m+=4)d.push([u[m],u[m+1],u[m+2],u[m+3]]);const h=r.getIndex();if(!h)throw new Error("The geometry doesn't have an index buffer");const c=Array.from(h.array),p=this._excludeTriangles(c,d,l,n),f=[];for(let m=0;m<p;m++)f[m]=c[m];return r.setIndex(f),e.onBeforeRender&&(i.onBeforeRender=e.onBeforeRender),i.bind(new Ot(e.skeleton.bones,e.skeleton.boneInverses),new ie),i}_createHeadlessModelForSkinnedMesh(e,n){const i=[];if(n.skeleton.bones.forEach((o,s)=>{this._isEraseTarget(o)&&i.push(s)}),!i.length){n.layers.enable(this._thirdPersonOnlyLayer),n.layers.enable(this._firstPersonOnlyLayer);return}n.layers.set(this._thirdPersonOnlyLayer);const r=this._createErasedMesh(n,i);e.add(r)}_createHeadlessModel(e){if(e.type==="Group")if(e.layers.set(this._thirdPersonOnlyLayer),this._isEraseTarget(e))e.traverse(n=>n.layers.set(this._thirdPersonOnlyLayer));else{const n=new Te;n.name=`_headless_${e.name}`,n.layers.set(this._firstPersonOnlyLayer),e.parent.add(n),e.children.filter(i=>i.type==="SkinnedMesh").forEach(i=>{const r=i;this._createHeadlessModelForSkinnedMesh(n,r)})}else if(e.type==="SkinnedMesh"){const n=e;this._createHeadlessModelForSkinnedMesh(e.parent,n)}else this._isEraseTarget(e)&&(e.layers.set(this._thirdPersonOnlyLayer),e.traverse(n=>n.layers.set(this._thirdPersonOnlyLayer)))}_isEraseTarget(e){return e===this.humanoid.getRawBoneNode("head")?!0:e.parent?this._isEraseTarget(e.parent):!1}};Nt.DEFAULT_FIRSTPERSON_ONLY_LAYER=9;Nt.DEFAULT_THIRDPERSON_ONLY_LAYER=10;var xn=Nt,Yr=new Set(["1.0","1.0-beta"]),qr=class{get name(){return"VRMFirstPersonLoaderPlugin"}constructor(t){this.parser=t}afterRoot(t){return C(this,null,function*(){const e=t.userData.vrmHumanoid;if(e!==null){if(e===void 0)throw new Error("VRMFirstPersonLoaderPlugin: vrmHumanoid is undefined. VRMHumanoidLoaderPlugin have to be used first");t.userData.vrmFirstPerson=yield this._import(t,e)}})}_import(t,e){return C(this,null,function*(){if(e==null)return null;const n=yield this._v1Import(t,e);if(n)return n;const i=yield this._v0Import(t,e);return i||null})}_v1Import(t,e){return C(this,null,function*(){var n,i;const r=this.parser.json;if(!(((n=r.extensionsUsed)==null?void 0:n.indexOf("VRMC_vrm"))!==-1))return null;const s=(i=r.extensions)==null?void 0:i.VRMC_vrm;if(!s)return null;const l=s.specVersion;if(!Yr.has(l))return console.warn(`VRMFirstPersonLoaderPlugin: Unknown VRMC_vrm specVersion "${l}"`),null;const a=s.firstPerson,u=[],d=yield mn(t);return Array.from(d.entries()).forEach(([h,c])=>{var p,f;const m=(p=a?.meshAnnotations)==null?void 0:p.find(g=>g.node===h);u.push({meshes:c,type:(f=m?.type)!=null?f:"auto"})}),new xn(e,u)})}_v0Import(t,e){return C(this,null,function*(){var n;const i=this.parser.json,r=(n=i.extensions)==null?void 0:n.VRM;if(!r)return null;const o=r.firstPerson;if(!o)return null;const s=[],l=yield mn(t);return Array.from(l.entries()).forEach(([a,u])=>{const d=i.nodes[a],h=o.meshAnnotations?o.meshAnnotations.find(c=>c.mesh===d.mesh):void 0;s.push({meshes:u,type:this._convertV0FlagToV1Type(h?.firstPersonFlag)})}),new xn(e,s)})}_convertV0FlagToV1Type(t){return t==="FirstPersonOnly"?"firstPersonOnly":t==="ThirdPersonOnly"?"thirdPersonOnly":t==="Both"?"both":"auto"}},yn=new _,wn=new _,Qr=new A,Tn=class extends Te{constructor(t){super(),this.vrmHumanoid=t,this._boneAxesMap=new Map,Object.values(t.humanBones).forEach(e=>{const n=new Pr(1);n.matrixAutoUpdate=!1,n.material.depthTest=!1,n.material.depthWrite=!1,this.add(n),this._boneAxesMap.set(e,n)})}dispose(){Array.from(this._boneAxesMap.values()).forEach(t=>{t.geometry.dispose(),t.material.dispose()})}updateMatrixWorld(t){Array.from(this._boneAxesMap.entries()).forEach(([e,n])=>{e.node.updateWorldMatrix(!0,!1),e.node.matrixWorld.decompose(yn,Qr,wn);const i=yn.set(.1,.1,.1).divide(wn);n.matrix.copy(e.node.matrixWorld).scale(i)}),super.updateMatrixWorld(t)}},lt=["hips","spine","chest","upperChest","neck","head","leftEye","rightEye","jaw","leftUpperLeg","leftLowerLeg","leftFoot","leftToes","rightUpperLeg","rightLowerLeg","rightFoot","rightToes","leftShoulder","leftUpperArm","leftLowerArm","leftHand","rightShoulder","rightUpperArm","rightLowerArm","rightHand","leftThumbMetacarpal","leftThumbProximal","leftThumbDistal","leftIndexProximal","leftIndexIntermediate","leftIndexDistal","leftMiddleProximal","leftMiddleIntermediate","leftMiddleDistal","leftRingProximal","leftRingIntermediate","leftRingDistal","leftLittleProximal","leftLittleIntermediate","leftLittleDistal","rightThumbMetacarpal","rightThumbProximal","rightThumbDistal","rightIndexProximal","rightIndexIntermediate","rightIndexDistal","rightMiddleProximal","rightMiddleIntermediate","rightMiddleDistal","rightRingProximal","rightRingIntermediate","rightRingDistal","rightLittleProximal","rightLittleIntermediate","rightLittleDistal"],$r={hips:null,spine:"hips",chest:"spine",upperChest:"chest",neck:"upperChest",head:"neck",leftEye:"head",rightEye:"head",jaw:"head",leftUpperLeg:"hips",leftLowerLeg:"leftUpperLeg",leftFoot:"leftLowerLeg",leftToes:"leftFoot",rightUpperLeg:"hips",rightLowerLeg:"rightUpperLeg",rightFoot:"rightLowerLeg",rightToes:"rightFoot",leftShoulder:"upperChest",leftUpperArm:"leftShoulder",leftLowerArm:"leftUpperArm",leftHand:"leftLowerArm",rightShoulder:"upperChest",rightUpperArm:"rightShoulder",rightLowerArm:"rightUpperArm",rightHand:"rightLowerArm",leftThumbMetacarpal:"leftHand",leftThumbProximal:"leftThumbMetacarpal",leftThumbDistal:"leftThumbProximal",leftIndexProximal:"leftHand",leftIndexIntermediate:"leftIndexProximal",leftIndexDistal:"leftIndexIntermediate",leftMiddleProximal:"leftHand",leftMiddleIntermediate:"leftMiddleProximal",leftMiddleDistal:"leftMiddleIntermediate",leftRingProximal:"leftHand",leftRingIntermediate:"leftRingProximal",leftRingDistal:"leftRingIntermediate",leftLittleProximal:"leftHand",leftLittleIntermediate:"leftLittleProximal",leftLittleDistal:"leftLittleIntermediate",rightThumbMetacarpal:"rightHand",rightThumbProximal:"rightThumbMetacarpal",rightThumbDistal:"rightThumbProximal",rightIndexProximal:"rightHand",rightIndexIntermediate:"rightIndexProximal",rightIndexDistal:"rightIndexIntermediate",rightMiddleProximal:"rightHand",rightMiddleIntermediate:"rightMiddleProximal",rightMiddleDistal:"rightMiddleIntermediate",rightRingProximal:"rightHand",rightRingIntermediate:"rightRingProximal",rightRingDistal:"rightRingIntermediate",rightLittleProximal:"rightHand",rightLittleIntermediate:"rightLittleProximal",rightLittleDistal:"rightLittleIntermediate"};function vi(t){return t.invert?t.invert():t.inverse(),t}var de=new _,he=new A,Et=class{constructor(t){this.humanBones=t,this.restPose=this.getAbsolutePose()}getAbsolutePose(){const t={};return Object.keys(this.humanBones).forEach(e=>{const n=e,i=this.getBoneNode(n);i&&(de.copy(i.position),he.copy(i.quaternion),t[n]={position:de.toArray(),rotation:he.toArray()})}),t}getPose(){const t={};return Object.keys(this.humanBones).forEach(e=>{const n=e,i=this.getBoneNode(n);if(!i)return;de.set(0,0,0),he.identity();const r=this.restPose[n];r?.position&&de.fromArray(r.position).negate(),r?.rotation&&vi(he.fromArray(r.rotation)),de.add(i.position),he.premultiply(i.quaternion),t[n]={position:de.toArray(),rotation:he.toArray()}}),t}setPose(t){Object.entries(t).forEach(([e,n])=>{const i=e,r=this.getBoneNode(i);if(!r)return;const o=this.restPose[i];o&&(n?.position&&(r.position.fromArray(n.position),o.position&&r.position.add(de.fromArray(o.position))),n?.rotation&&(r.quaternion.fromArray(n.rotation),o.rotation&&r.quaternion.multiply(he.fromArray(o.rotation))))})}resetPose(){Object.entries(this.restPose).forEach(([t,e])=>{const n=this.getBoneNode(t);n&&(e?.position&&n.position.fromArray(e.position),e?.rotation&&n.quaternion.fromArray(e.rotation))})}getBone(t){var e;return(e=this.humanBones[t])!=null?e:void 0}getBoneNode(t){var e,n;return(n=(e=this.humanBones[t])==null?void 0:e.node)!=null?n:null}},ut=new _,Zr=new A,Jr=new _,Rn=class Mi extends Et{static _setupTransforms(e){const n=new we;n.name="VRMHumanoidRig";const i={},r={},o={};lt.forEach(l=>{var a;const u=e.getBoneNode(l);if(u){const d=new _,h=new A;u.updateWorldMatrix(!0,!1),u.matrixWorld.decompose(d,h,ut),i[l]=d,r[l]=u.quaternion.clone();const c=new A;(a=u.parent)==null||a.matrixWorld.decompose(ut,c,ut),o[l]=c}});const s={};return lt.forEach(l=>{var a;const u=e.getBoneNode(l);if(u){const d=i[l];let h=l,c;for(;c==null&&(h=$r[h],h!=null);)c=i[h];const p=new we;p.name="Normalized_"+u.name,(h?(a=s[h])==null?void 0:a.node:n).add(p),p.position.copy(d),c&&p.position.sub(c),s[l]={node:p}}}),{rigBones:s,root:n,parentWorldRotations:o,boneRotations:r}}constructor(e){const{rigBones:n,root:i,parentWorldRotations:r,boneRotations:o}=Mi._setupTransforms(e);super(n),this.original=e,this.root=i,this._parentWorldRotations=r,this._boneRotations=o}update(){lt.forEach(e=>{const n=this.original.getBoneNode(e);if(n!=null){const i=this.getBoneNode(e),r=this._parentWorldRotations[e],o=Zr.copy(r).invert(),s=this._boneRotations[e];if(n.quaternion.copy(i.quaternion).multiply(r).premultiply(o).multiply(s),e==="hips"){const l=i.getWorldPosition(Jr);n.parent.updateWorldMatrix(!0,!1);const a=n.parent.matrixWorld,u=l.applyMatrix4(a.invert());n.position.copy(u)}}})}},Sn=class xi{get restPose(){return console.warn("VRMHumanoid: restPose is deprecated. Use either rawRestPose or normalizedRestPose instead."),this.rawRestPose}get rawRestPose(){return this._rawHumanBones.restPose}get normalizedRestPose(){return this._normalizedHumanBones.restPose}get humanBones(){return this._rawHumanBones.humanBones}get rawHumanBones(){return this._rawHumanBones.humanBones}get normalizedHumanBones(){return this._normalizedHumanBones.humanBones}get normalizedHumanBonesRoot(){return this._normalizedHumanBones.root}constructor(e,n){var i;this.autoUpdateHumanBones=(i=n?.autoUpdateHumanBones)!=null?i:!0,this._rawHumanBones=new Et(e),this._normalizedHumanBones=new Rn(this._rawHumanBones)}copy(e){return this.autoUpdateHumanBones=e.autoUpdateHumanBones,this._rawHumanBones=new Et(e.humanBones),this._normalizedHumanBones=new Rn(this._rawHumanBones),this}clone(){return new xi(this.humanBones,{autoUpdateHumanBones:this.autoUpdateHumanBones}).copy(this)}getAbsolutePose(){return console.warn("VRMHumanoid: getAbsolutePose() is deprecated. Use either getRawAbsolutePose() or getNormalizedAbsolutePose() instead."),this.getRawAbsolutePose()}getRawAbsolutePose(){return this._rawHumanBones.getAbsolutePose()}getNormalizedAbsolutePose(){return this._normalizedHumanBones.getAbsolutePose()}getPose(){return console.warn("VRMHumanoid: getPose() is deprecated. Use either getRawPose() or getNormalizedPose() instead."),this.getRawPose()}getRawPose(){return this._rawHumanBones.getPose()}getNormalizedPose(){return this._normalizedHumanBones.getPose()}setPose(e){return console.warn("VRMHumanoid: setPose() is deprecated. Use either setRawPose() or setNormalizedPose() instead."),this.setRawPose(e)}setRawPose(e){return this._rawHumanBones.setPose(e)}setNormalizedPose(e){return this._normalizedHumanBones.setPose(e)}resetPose(){return console.warn("VRMHumanoid: resetPose() is deprecated. Use either resetRawPose() or resetNormalizedPose() instead."),this.resetRawPose()}resetRawPose(){return this._rawHumanBones.resetPose()}resetNormalizedPose(){return this._normalizedHumanBones.resetPose()}getBone(e){return console.warn("VRMHumanoid: getBone() is deprecated. Use either getRawBone() or getNormalizedBone() instead."),this.getRawBone(e)}getRawBone(e){return this._rawHumanBones.getBone(e)}getNormalizedBone(e){return this._normalizedHumanBones.getBone(e)}getBoneNode(e){return console.warn("VRMHumanoid: getBoneNode() is deprecated. Use either getRawBoneNode() or getNormalizedBoneNode() instead."),this.getRawBoneNode(e)}getRawBoneNode(e){return this._rawHumanBones.getBoneNode(e)}getNormalizedBoneNode(e){return this._normalizedHumanBones.getBoneNode(e)}update(){this.autoUpdateHumanBones&&this._normalizedHumanBones.update()}},Kr={Hips:"hips",Spine:"spine",Head:"head",LeftUpperLeg:"leftUpperLeg",LeftLowerLeg:"leftLowerLeg",LeftFoot:"leftFoot",RightUpperLeg:"rightUpperLeg",RightLowerLeg:"rightLowerLeg",RightFoot:"rightFoot",LeftUpperArm:"leftUpperArm",LeftLowerArm:"leftLowerArm",LeftHand:"leftHand",RightUpperArm:"rightUpperArm",RightLowerArm:"rightLowerArm",RightHand:"rightHand"},eo=new Set(["1.0","1.0-beta"]),An={leftThumbProximal:"leftThumbMetacarpal",leftThumbIntermediate:"leftThumbProximal",rightThumbProximal:"rightThumbMetacarpal",rightThumbIntermediate:"rightThumbProximal"},to=class{get name(){return"VRMHumanoidLoaderPlugin"}constructor(t,e){this.parser=t,this.helperRoot=e?.helperRoot,this.autoUpdateHumanBones=e?.autoUpdateHumanBones}afterRoot(t){return C(this,null,function*(){t.userData.vrmHumanoid=yield this._import(t)})}_import(t){return C(this,null,function*(){const e=yield this._v1Import(t);if(e)return e;const n=yield this._v0Import(t);return n||null})}_v1Import(t){return C(this,null,function*(){var e,n;const i=this.parser.json;if(!(((e=i.extensionsUsed)==null?void 0:e.indexOf("VRMC_vrm"))!==-1))return null;const o=(n=i.extensions)==null?void 0:n.VRMC_vrm;if(!o)return null;const s=o.specVersion;if(!eo.has(s))return console.warn(`VRMHumanoidLoaderPlugin: Unknown VRMC_vrm specVersion "${s}"`),null;const l=o.humanoid;if(!l)return null;const a=l.humanBones.leftThumbIntermediate!=null||l.humanBones.rightThumbIntermediate!=null,u={};l.humanBones!=null&&(yield Promise.all(Object.entries(l.humanBones).map(h=>C(this,[h],function*([c,p]){let f=c;const m=p.node;if(a){const v=An[f];v!=null&&(f=v)}const g=yield this.parser.getDependency("node",m);if(g==null){console.warn(`A glTF node bound to the humanoid bone ${f} (index = ${m}) does not exist`);return}u[f]={node:g}}))));const d=new Sn(this._ensureRequiredBonesExist(u),{autoUpdateHumanBones:this.autoUpdateHumanBones});if(t.scene.add(d.normalizedHumanBonesRoot),this.helperRoot){const h=new Tn(d);this.helperRoot.add(h),h.renderOrder=this.helperRoot.renderOrder}return d})}_v0Import(t){return C(this,null,function*(){var e;const i=(e=this.parser.json.extensions)==null?void 0:e.VRM;if(!i)return null;const r=i.humanoid;if(!r)return null;const o={};r.humanBones!=null&&(yield Promise.all(r.humanBones.map(l=>C(this,null,function*(){const a=l.bone,u=l.node;if(a==null||u==null)return;if(u<0){console.warn(`A glTF node index for the humanoid bone ${a} is negative (${u}), ignoring this bone.`);return}const d=yield this.parser.getDependency("node",u);if(d==null){console.warn(`A glTF node bound to the humanoid bone ${a} (index = ${u}) does not exist`);return}const h=An[a],c=h??a;if(o[c]!=null){console.warn(`Multiple bone entries for ${c} detected (index = ${u}), ignoring duplicated entries.`);return}o[c]={node:d}}))));const s=new Sn(this._ensureRequiredBonesExist(o),{autoUpdateHumanBones:this.autoUpdateHumanBones});if(t.scene.add(s.normalizedHumanBonesRoot),this.helperRoot){const l=new Tn(s);this.helperRoot.add(l),l.renderOrder=this.helperRoot.renderOrder}return s})}_ensureRequiredBonesExist(t){const e=Object.values(Kr).filter(n=>t[n]==null);if(e.length>0)throw new Error(`VRMHumanoidLoaderPlugin: These humanoid bones are required but not exist: ${e.join(", ")}`);return t}},En=class extends se{constructor(){super(),this._currentTheta=0,this._currentRadius=0,this.theta=0,this.radius=0,this._currentTheta=0,this._currentRadius=0,this._attrPos=new z(new Float32Array(195),3),this.setAttribute("position",this._attrPos),this._attrIndex=new z(new Uint16Array(189),1),this.setIndex(this._attrIndex),this._buildIndex(),this.update()}update(){let t=!1;this._currentTheta!==this.theta&&(this._currentTheta=this.theta,t=!0),this._currentRadius!==this.radius&&(this._currentRadius=this.radius,t=!0),t&&this._buildPosition()}_buildPosition(){this._attrPos.setXYZ(0,0,0,0);for(let t=0;t<64;t++){const e=t/63*this._currentTheta;this._attrPos.setXYZ(t+1,this._currentRadius*Math.sin(e),0,this._currentRadius*Math.cos(e))}this._attrPos.needsUpdate=!0}_buildIndex(){for(let t=0;t<63;t++)this._attrIndex.setXYZ(t*3,0,t+1,t+2);this._attrIndex.needsUpdate=!0}},no=class extends se{constructor(){super(),this.radius=0,this._currentRadius=0,this.tail=new _,this._currentTail=new _,this._attrPos=new z(new Float32Array(294),3),this.setAttribute("position",this._attrPos),this._attrIndex=new z(new Uint16Array(194),1),this.setIndex(this._attrIndex),this._buildIndex(),this.update()}update(){let t=!1;this._currentRadius!==this.radius&&(this._currentRadius=this.radius,t=!0),this._currentTail.equals(this.tail)||(this._currentTail.copy(this.tail),t=!0),t&&this._buildPosition()}_buildPosition(){for(let t=0;t<32;t++){const e=t/16*Math.PI;this._attrPos.setXYZ(t,Math.cos(e),Math.sin(e),0),this._attrPos.setXYZ(32+t,0,Math.cos(e),Math.sin(e)),this._attrPos.setXYZ(64+t,Math.sin(e),0,Math.cos(e))}this.scale(this._currentRadius,this._currentRadius,this._currentRadius),this.translate(this._currentTail.x,this._currentTail.y,this._currentTail.z),this._attrPos.setXYZ(96,0,0,0),this._attrPos.setXYZ(97,this._currentTail.x,this._currentTail.y,this._currentTail.z),this._attrPos.needsUpdate=!0}_buildIndex(){for(let t=0;t<32;t++){const e=(t+1)%32;this._attrIndex.setXY(t*2,t,e),this._attrIndex.setXY(64+t*2,32+t,32+e),this._attrIndex.setXY(128+t*2,64+t,64+e)}this._attrIndex.setXY(192,96,97),this._attrIndex.needsUpdate=!0}},ke=new A,Pn=new A,Ae=new _,Ln=new _,bn=Math.sqrt(2)/2,io=new A(0,0,-bn,bn),ro=new _(0,1,0),oo=class extends Te{constructor(t){super(),this.matrixAutoUpdate=!1,this.vrmLookAt=t;{const e=new En;e.radius=.5;const n=new ln({color:65280,transparent:!0,opacity:.5,side:un,depthTest:!1,depthWrite:!1});this._meshPitch=new dn(e,n),this.add(this._meshPitch)}{const e=new En;e.radius=.5;const n=new ln({color:16711680,transparent:!0,opacity:.5,side:un,depthTest:!1,depthWrite:!1});this._meshYaw=new dn(e,n),this.add(this._meshYaw)}{const e=new no;e.radius=.1;const n=new rt({color:16777215,depthTest:!1,depthWrite:!1});this._lineTarget=new Ct(e,n),this._lineTarget.frustumCulled=!1,this.add(this._lineTarget)}}dispose(){this._meshYaw.geometry.dispose(),this._meshYaw.material.dispose(),this._meshPitch.geometry.dispose(),this._meshPitch.material.dispose(),this._lineTarget.geometry.dispose(),this._lineTarget.material.dispose()}updateMatrixWorld(t){const e=U.DEG2RAD*this.vrmLookAt.yaw;this._meshYaw.geometry.theta=e,this._meshYaw.geometry.update();const n=U.DEG2RAD*this.vrmLookAt.pitch;this._meshPitch.geometry.theta=n,this._meshPitch.geometry.update(),this.vrmLookAt.getLookAtWorldPosition(Ae),this.vrmLookAt.getLookAtWorldQuaternion(ke),ke.multiply(this.vrmLookAt.getFaceFrontQuaternion(Pn)),this._meshYaw.position.copy(Ae),this._meshYaw.quaternion.copy(ke),this._meshPitch.position.copy(Ae),this._meshPitch.quaternion.copy(ke),this._meshPitch.quaternion.multiply(Pn.setFromAxisAngle(ro,e)),this._meshPitch.quaternion.multiply(io);const{target:i,autoUpdate:r}=this.vrmLookAt;i!=null&&r&&(i.getWorldPosition(Ln).sub(Ae),this._lineTarget.geometry.tail.copy(Ln),this._lineTarget.geometry.update(),this._lineTarget.position.copy(Ae)),super.updateMatrixWorld(t)}},so=new _,ao=new _;function Pt(t,e){return t.matrixWorld.decompose(so,e,ao),e}function Qe(t){return[Math.atan2(-t.z,t.x),Math.atan2(t.y,Math.sqrt(t.x*t.x+t.z*t.z))]}function In(t){const e=Math.round(t/2/Math.PI);return t-2*Math.PI*e}var Cn=new _(0,0,1),lo=new _,uo=new _,ho=new _,co=new A,dt=new A,On=new A,po=new A,ht=new it,yi=class wi{constructor(e,n){this.offsetFromHeadBone=new _,this.autoUpdate=!0,this.faceFront=new _(0,0,1),this.humanoid=e,this.applier=n,this._yaw=0,this._pitch=0,this._needsUpdate=!0,this._restHeadWorldQuaternion=this.getLookAtWorldQuaternion(new A)}get yaw(){return this._yaw}set yaw(e){this._yaw=e,this._needsUpdate=!0}get pitch(){return this._pitch}set pitch(e){this._pitch=e,this._needsUpdate=!0}get euler(){return console.warn("VRMLookAt: euler is deprecated. use getEuler() instead."),this.getEuler(new it)}getEuler(e){return e.set(U.DEG2RAD*this._pitch,U.DEG2RAD*this._yaw,0,"YXZ")}copy(e){if(this.humanoid!==e.humanoid)throw new Error("VRMLookAt: humanoid must be same in order to copy");return this.offsetFromHeadBone.copy(e.offsetFromHeadBone),this.applier=e.applier,this.autoUpdate=e.autoUpdate,this.target=e.target,this.faceFront.copy(e.faceFront),this}clone(){return new wi(this.humanoid,this.applier).copy(this)}reset(){this._yaw=0,this._pitch=0,this._needsUpdate=!0}getLookAtWorldPosition(e){const n=this.humanoid.getRawBoneNode("head");return e.copy(this.offsetFromHeadBone).applyMatrix4(n.matrixWorld)}getLookAtWorldQuaternion(e){const n=this.humanoid.getRawBoneNode("head");return Pt(n,e)}getFaceFrontQuaternion(e){if(this.faceFront.distanceToSquared(Cn)<.01)return e.copy(this._restHeadWorldQuaternion).invert();const[n,i]=Qe(this.faceFront);return ht.set(0,.5*Math.PI+n,i,"YZX"),e.setFromEuler(ht).premultiply(po.copy(this._restHeadWorldQuaternion).invert())}getLookAtWorldDirection(e){return this.getLookAtWorldQuaternion(dt),this.getFaceFrontQuaternion(On),e.copy(Cn).applyQuaternion(dt).applyQuaternion(On).applyEuler(this.getEuler(ht))}lookAt(e){const n=co.copy(this._restHeadWorldQuaternion).multiply(vi(this.getLookAtWorldQuaternion(dt))),i=this.getLookAtWorldPosition(uo),r=ho.copy(e).sub(i).applyQuaternion(n).normalize(),[o,s]=Qe(this.faceFront),[l,a]=Qe(r),u=In(l-o),d=In(s-a);this._yaw=U.RAD2DEG*u,this._pitch=U.RAD2DEG*d,this._needsUpdate=!0}update(e){this.target!=null&&this.autoUpdate&&this.lookAt(this.target.getWorldPosition(lo)),this._needsUpdate&&(this._needsUpdate=!1,this.applier.applyYawPitch(this._yaw,this._pitch))}};yi.EULER_ORDER="YXZ";var fo=yi,mo=new _(0,0,1),K=new A,ge=new A,q=new it(0,0,0,"YXZ"),$e=class{constructor(t,e,n,i,r){this.humanoid=t,this.rangeMapHorizontalInner=e,this.rangeMapHorizontalOuter=n,this.rangeMapVerticalDown=i,this.rangeMapVerticalUp=r,this.faceFront=new _(0,0,1),this._restQuatLeftEye=new A,this._restQuatRightEye=new A,this._restLeftEyeParentWorldQuat=new A,this._restRightEyeParentWorldQuat=new A;const o=this.humanoid.getRawBoneNode("leftEye"),s=this.humanoid.getRawBoneNode("rightEye");o&&(this._restQuatLeftEye.copy(o.quaternion),Pt(o.parent,this._restLeftEyeParentWorldQuat)),s&&(this._restQuatRightEye.copy(s.quaternion),Pt(s.parent,this._restRightEyeParentWorldQuat))}applyYawPitch(t,e){const n=this.humanoid.getRawBoneNode("leftEye"),i=this.humanoid.getRawBoneNode("rightEye"),r=this.humanoid.getNormalizedBoneNode("leftEye"),o=this.humanoid.getNormalizedBoneNode("rightEye");n&&(e<0?q.x=-U.DEG2RAD*this.rangeMapVerticalDown.map(-e):q.x=U.DEG2RAD*this.rangeMapVerticalUp.map(e),t<0?q.y=-U.DEG2RAD*this.rangeMapHorizontalInner.map(-t):q.y=U.DEG2RAD*this.rangeMapHorizontalOuter.map(t),K.setFromEuler(q),this._getWorldFaceFrontQuat(ge),r.quaternion.copy(ge).multiply(K).multiply(ge.invert()),K.copy(this._restLeftEyeParentWorldQuat),n.quaternion.copy(r.quaternion).multiply(K).premultiply(K.invert()).multiply(this._restQuatLeftEye)),i&&(e<0?q.x=-U.DEG2RAD*this.rangeMapVerticalDown.map(-e):q.x=U.DEG2RAD*this.rangeMapVerticalUp.map(e),t<0?q.y=-U.DEG2RAD*this.rangeMapHorizontalOuter.map(-t):q.y=U.DEG2RAD*this.rangeMapHorizontalInner.map(t),K.setFromEuler(q),this._getWorldFaceFrontQuat(ge),o.quaternion.copy(ge).multiply(K).multiply(ge.invert()),K.copy(this._restRightEyeParentWorldQuat),i.quaternion.copy(o.quaternion).multiply(K).premultiply(K.invert()).multiply(this._restQuatRightEye))}lookAt(t){console.warn("VRMLookAtBoneApplier: lookAt() is deprecated. use apply() instead.");const e=U.RAD2DEG*t.y,n=U.RAD2DEG*t.x;this.applyYawPitch(e,n)}_getWorldFaceFrontQuat(t){if(this.faceFront.distanceToSquared(mo)<.01)return t.identity();const[e,n]=Qe(this.faceFront);return q.set(0,.5*Math.PI+e,n,"YZX"),t.setFromEuler(q)}};$e.type="bone";var Lt=class{constructor(t,e,n,i,r){this.expressions=t,this.rangeMapHorizontalInner=e,this.rangeMapHorizontalOuter=n,this.rangeMapVerticalDown=i,this.rangeMapVerticalUp=r}applyYawPitch(t,e){e<0?(this.expressions.setValue("lookDown",0),this.expressions.setValue("lookUp",this.rangeMapVerticalUp.map(-e))):(this.expressions.setValue("lookUp",0),this.expressions.setValue("lookDown",this.rangeMapVerticalDown.map(e))),t<0?(this.expressions.setValue("lookLeft",0),this.expressions.setValue("lookRight",this.rangeMapHorizontalOuter.map(-t))):(this.expressions.setValue("lookRight",0),this.expressions.setValue("lookLeft",this.rangeMapHorizontalOuter.map(t)))}lookAt(t){console.warn("VRMLookAtBoneApplier: lookAt() is deprecated. use apply() instead.");const e=U.RAD2DEG*t.y,n=U.RAD2DEG*t.x;this.applyYawPitch(e,n)}};Lt.type="expression";var Un=class{constructor(t,e){this.inputMaxValue=t,this.outputScale=e}map(t){return this.outputScale*di(t/this.inputMaxValue)}},go=new Set(["1.0","1.0-beta"]),He=.01,_o=class{get name(){return"VRMLookAtLoaderPlugin"}constructor(t,e){this.parser=t,this.helperRoot=e?.helperRoot}afterRoot(t){return C(this,null,function*(){const e=t.userData.vrmHumanoid;if(e===null)return;if(e===void 0)throw new Error("VRMLookAtLoaderPlugin: vrmHumanoid is undefined. VRMHumanoidLoaderPlugin have to be used first");const n=t.userData.vrmExpressionManager;if(n!==null){if(n===void 0)throw new Error("VRMLookAtLoaderPlugin: vrmExpressionManager is undefined. VRMExpressionLoaderPlugin have to be used first");t.userData.vrmLookAt=yield this._import(t,e,n)}})}_import(t,e,n){return C(this,null,function*(){if(e==null||n==null)return null;const i=yield this._v1Import(t,e,n);if(i)return i;const r=yield this._v0Import(t,e,n);return r||null})}_v1Import(t,e,n){return C(this,null,function*(){var i,r,o;const s=this.parser.json;if(!(((i=s.extensionsUsed)==null?void 0:i.indexOf("VRMC_vrm"))!==-1))return null;const a=(r=s.extensions)==null?void 0:r.VRMC_vrm;if(!a)return null;const u=a.specVersion;if(!go.has(u))return console.warn(`VRMLookAtLoaderPlugin: Unknown VRMC_vrm specVersion "${u}"`),null;const d=a.lookAt;if(!d)return null;const h=d.type==="expression"?1:10,c=this._v1ImportRangeMap(d.rangeMapHorizontalInner,h),p=this._v1ImportRangeMap(d.rangeMapHorizontalOuter,h),f=this._v1ImportRangeMap(d.rangeMapVerticalDown,h),m=this._v1ImportRangeMap(d.rangeMapVerticalUp,h);let g;d.type==="expression"?g=new Lt(n,c,p,f,m):g=new $e(e,c,p,f,m);const v=this._importLookAt(e,g);return v.offsetFromHeadBone.fromArray((o=d.offsetFromHeadBone)!=null?o:[0,.06,0]),v})}_v1ImportRangeMap(t,e){var n,i;let r=(n=t?.inputMaxValue)!=null?n:90;const o=(i=t?.outputScale)!=null?i:e;return r<He&&(console.warn("VRMLookAtLoaderPlugin: inputMaxValue of a range map is too small. Consider reviewing the range map!"),r=He),new Un(r,o)}_v0Import(t,e,n){return C(this,null,function*(){var i,r,o,s;const a=(i=this.parser.json.extensions)==null?void 0:i.VRM;if(!a)return null;const u=a.firstPerson;if(!u)return null;const d=u.lookAtTypeName==="BlendShape"?1:10,h=this._v0ImportDegreeMap(u.lookAtHorizontalInner,d),c=this._v0ImportDegreeMap(u.lookAtHorizontalOuter,d),p=this._v0ImportDegreeMap(u.lookAtVerticalDown,d),f=this._v0ImportDegreeMap(u.lookAtVerticalUp,d);let m;u.lookAtTypeName==="BlendShape"?m=new Lt(n,h,c,p,f):m=new $e(e,h,c,p,f);const g=this._importLookAt(e,m);return u.firstPersonBoneOffset?g.offsetFromHeadBone.set((r=u.firstPersonBoneOffset.x)!=null?r:0,(o=u.firstPersonBoneOffset.y)!=null?o:.06,-((s=u.firstPersonBoneOffset.z)!=null?s:0)):g.offsetFromHeadBone.set(0,.06,0),g.faceFront.set(0,0,-1),m instanceof $e&&m.faceFront.set(0,0,-1),g})}_v0ImportDegreeMap(t,e){var n,i;const r=t?.curve;JSON.stringify(r)!=="[0,0,0,1,1,1,1,0]"&&console.warn("Curves of LookAtDegreeMap defined in VRM 0.0 are not supported");let o=(n=t?.xRange)!=null?n:90;const s=(i=t?.yRange)!=null?i:e;return o<He&&(console.warn("VRMLookAtLoaderPlugin: xRange of a degree map is too small. Consider reviewing the degree map!"),o=He),new Un(o,s)}_importLookAt(t,e){const n=new fo(t,e);if(this.helperRoot){const i=new oo(n);this.helperRoot.add(i),i.renderOrder=this.helperRoot.renderOrder}return n}};function vo(t,e){return typeof t!="string"||t===""?"":(/^https?:\/\//i.test(e)&&/^\//.test(t)&&(e=e.replace(/(^https?:\/\/[^/]+).*/i,"$1")),/^(https?:)?\/\//i.test(t)||/^data:.*,.*$/i.test(t)||/^blob:.*$/i.test(t)?t:e+t)}var Mo=new Set(["1.0","1.0-beta"]),xo=class{get name(){return"VRMMetaLoaderPlugin"}constructor(t,e){var n,i,r;this.parser=t,this.needThumbnailImage=(n=e?.needThumbnailImage)!=null?n:!1,this.acceptLicenseUrls=(i=e?.acceptLicenseUrls)!=null?i:["https://vrm.dev/licenses/1.0/"],this.acceptV0Meta=(r=e?.acceptV0Meta)!=null?r:!0}afterRoot(t){return C(this,null,function*(){t.userData.vrmMeta=yield this._import(t)})}_import(t){return C(this,null,function*(){const e=yield this._v1Import(t);if(e!=null)return e;const n=yield this._v0Import(t);return n??null})}_v1Import(t){return C(this,null,function*(){var e,n,i;const r=this.parser.json;if(!(((e=r.extensionsUsed)==null?void 0:e.indexOf("VRMC_vrm"))!==-1))return null;const s=(n=r.extensions)==null?void 0:n.VRMC_vrm;if(s==null)return null;const l=s.specVersion;if(!Mo.has(l))return console.warn(`VRMMetaLoaderPlugin: Unknown VRMC_vrm specVersion "${l}"`),null;const a=s.meta;if(!a)return null;const u=a.licenseUrl;if(!new Set(this.acceptLicenseUrls).has(u))throw new Error(`VRMMetaLoaderPlugin: The license url "${u}" is not accepted`);let h;return this.needThumbnailImage&&a.thumbnailImage!=null&&(h=(i=yield this._extractGLTFImage(a.thumbnailImage))!=null?i:void 0),{metaVersion:"1",name:a.name,version:a.version,authors:a.authors,copyrightInformation:a.copyrightInformation,contactInformation:a.contactInformation,references:a.references,thirdPartyLicenses:a.thirdPartyLicenses,thumbnailImage:h,licenseUrl:a.licenseUrl,avatarPermission:a.avatarPermission,allowExcessivelyViolentUsage:a.allowExcessivelyViolentUsage,allowExcessivelySexualUsage:a.allowExcessivelySexualUsage,commercialUsage:a.commercialUsage,allowPoliticalOrReligiousUsage:a.allowPoliticalOrReligiousUsage,allowAntisocialOrHateUsage:a.allowAntisocialOrHateUsage,creditNotation:a.creditNotation,allowRedistribution:a.allowRedistribution,modification:a.modification,otherLicenseUrl:a.otherLicenseUrl}})}_v0Import(t){return C(this,null,function*(){var e;const i=(e=this.parser.json.extensions)==null?void 0:e.VRM;if(!i)return null;const r=i.meta;if(!r)return null;if(!this.acceptV0Meta)throw new Error("VRMMetaLoaderPlugin: Attempted to load VRM0.0 meta but acceptV0Meta is false");let o;return this.needThumbnailImage&&r.texture!=null&&r.texture!==-1&&(o=yield this.parser.getDependency("texture",r.texture)),{metaVersion:"0",allowedUserName:r.allowedUserName,author:r.author,commercialUssageName:r.commercialUssageName,contactInformation:r.contactInformation,licenseName:r.licenseName,otherLicenseUrl:r.otherLicenseUrl,otherPermissionUrl:r.otherPermissionUrl,reference:r.reference,sexualUssageName:r.sexualUssageName,texture:o??void 0,title:r.title,version:r.version,violentUssageName:r.violentUssageName}})}_extractGLTFImage(t){return C(this,null,function*(){var e;const i=(e=this.parser.json.images)==null?void 0:e[t];if(i==null)return console.warn(`VRMMetaLoaderPlugin: Attempt to use images[${t}] of glTF as a thumbnail but the image doesn't exist`),null;let r=i.uri;if(i.bufferView!=null){const s=yield this.parser.getDependency("bufferView",i.bufferView),l=new Blob([s],{type:i.mimeType});r=URL.createObjectURL(l)}return r==null?(console.warn(`VRMMetaLoaderPlugin: Attempt to use images[${t}] of glTF as a thumbnail but the image couldn't load properly`),null):yield new yr().loadAsync(vo(r,this.parser.options.path)).catch(s=>(console.error(s),console.warn("VRMMetaLoaderPlugin: Failed to load a thumbnail image"),null))})}},yo=class{constructor(t){this.scene=t.scene,this.meta=t.meta,this.humanoid=t.humanoid,this.expressionManager=t.expressionManager,this.firstPerson=t.firstPerson,this.lookAt=t.lookAt}update(t){this.humanoid.update(),this.lookAt&&this.lookAt.update(t),this.expressionManager&&this.expressionManager.update()}},wo=class extends yo{constructor(t){super(t),this.materials=t.materials,this.springBoneManager=t.springBoneManager,this.nodeConstraintManager=t.nodeConstraintManager}update(t){super.update(t),this.nodeConstraintManager&&this.nodeConstraintManager.update(),this.springBoneManager&&this.springBoneManager.update(t),this.materials&&this.materials.forEach(e=>{e.update&&e.update(t)})}},To=Object.defineProperty,Nn=Object.getOwnPropertySymbols,Ro=Object.prototype.hasOwnProperty,So=Object.prototype.propertyIsEnumerable,Vn=(t,e,n)=>e in t?To(t,e,{enumerable:!0,configurable:!0,writable:!0,value:n}):t[e]=n,Fn=(t,e)=>{for(var n in e||(e={}))Ro.call(e,n)&&Vn(t,n,e[n]);if(Nn)for(var n of Nn(e))So.call(e,n)&&Vn(t,n,e[n]);return t},pe=(t,e,n)=>new Promise((i,r)=>{var o=a=>{try{l(n.next(a))}catch(u){r(u)}},s=a=>{try{l(n.throw(a))}catch(u){r(u)}},l=a=>a.done?i(a.value):Promise.resolve(a.value).then(o,s);l((n=n.apply(t,e)).next())}),Ao={"":3e3,srgb:3001};function Eo(t,e){parseInt(Je,10)>=152?t.colorSpace=e:t.encoding=Ao[e]}var Po=class{get pending(){return Promise.all(this._pendings)}constructor(t,e){this._parser=t,this._materialParams=e,this._pendings=[]}assignPrimitive(t,e){e!=null&&(this._materialParams[t]=e)}assignColor(t,e,n){if(e!=null){const i=new $().fromArray(e);n&&i.convertSRGBToLinear(),this._materialParams[t]=i}}assignTexture(t,e,n){return pe(this,null,function*(){const i=pe(this,null,function*(){if(e!=null){const r=yield this._parser.assignTexture(this._materialParams,t,e);if(r==null){console.warn("GLTFMToonMaterialParamsAssignHelper: Failed to load texture. The rendering result may be wrong");return}n&&Eo(r,"srgb")}});return this._pendings.push(i),i})}assignTextureByIndex(t,e,n){return pe(this,null,function*(){return this.assignTexture(t,e!=null?{index:e}:void 0,n)})}},Lo=`// #define PHONG

varying vec3 vViewPosition;

#ifndef FLAT_SHADED
  varying vec3 vNormal;
#endif

#include <common>

// #include <uv_pars_vertex>
#ifdef MTOON_USE_UV
  varying vec2 vUv;

  // COMPAT: pre-r151 uses a common uvTransform
  #if THREE_VRM_THREE_REVISION < 151
    uniform mat3 uvTransform;
  #endif
#endif

// #include <uv2_pars_vertex>
// COMAPT: pre-r151 uses uv2 for lightMap and aoMap
#if THREE_VRM_THREE_REVISION < 151
  #if defined( USE_LIGHTMAP ) || defined( USE_AOMAP )
    attribute vec2 uv2;
    varying vec2 vUv2;
    uniform mat3 uv2Transform;
  #endif
#endif

// #include <displacementmap_pars_vertex>
// #include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>

#ifdef USE_OUTLINEWIDTHMULTIPLYTEXTURE
  uniform sampler2D outlineWidthMultiplyTexture;
  uniform mat3 outlineWidthMultiplyTextureUvTransform;
#endif

uniform float outlineWidthFactor;

void main() {

  // #include <uv_vertex>
  #ifdef MTOON_USE_UV
    // COMPAT: pre-r151 uses a common uvTransform
    #if THREE_VRM_THREE_REVISION >= 151
      vUv = uv;
    #else
      vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
    #endif
  #endif

  // #include <uv2_vertex>
  // COMAPT: pre-r151 uses uv2 for lightMap and aoMap
  #if THREE_VRM_THREE_REVISION < 151
    #if defined( USE_LIGHTMAP ) || defined( USE_AOMAP )
      vUv2 = ( uv2Transform * vec3( uv2, 1 ) ).xy;
    #endif
  #endif

  #include <color_vertex>

  #include <beginnormal_vertex>
  #include <morphnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>

  // we need this to compute the outline properly
  objectNormal = normalize( objectNormal );

  #include <defaultnormal_vertex>

  #ifndef FLAT_SHADED // Normal computed with derivatives when FLAT_SHADED
    vNormal = normalize( transformedNormal );
  #endif

  #include <begin_vertex>

  #include <morphtarget_vertex>
  #include <skinning_vertex>
  // #include <displacementmap_vertex>
  #include <project_vertex>
  #include <logdepthbuf_vertex>
  #include <clipping_planes_vertex>

  vViewPosition = - mvPosition.xyz;

  #ifdef OUTLINE
    float worldNormalLength = length( transformedNormal );
    vec3 outlineOffset = outlineWidthFactor * worldNormalLength * objectNormal;

    #ifdef USE_OUTLINEWIDTHMULTIPLYTEXTURE
      vec2 outlineWidthMultiplyTextureUv = ( outlineWidthMultiplyTextureUvTransform * vec3( vUv, 1 ) ).xy;
      float outlineTex = texture2D( outlineWidthMultiplyTexture, outlineWidthMultiplyTextureUv ).g;
      outlineOffset *= outlineTex;
    #endif

    #ifdef OUTLINE_WIDTH_SCREEN
      outlineOffset *= vViewPosition.z / projectionMatrix[ 1 ].y;
    #endif

    gl_Position = projectionMatrix * modelViewMatrix * vec4( outlineOffset + transformed, 1.0 );

    gl_Position.z += 1E-6 * gl_Position.w; // anti-artifact magic
  #endif

  #include <worldpos_vertex>
  // #include <envmap_vertex>
  #include <shadowmap_vertex>
  #include <fog_vertex>

}`,bo=`// #define PHONG

uniform vec3 litFactor;

uniform float opacity;

uniform vec3 shadeColorFactor;
#ifdef USE_SHADEMULTIPLYTEXTURE
  uniform sampler2D shadeMultiplyTexture;
  uniform mat3 shadeMultiplyTextureUvTransform;
#endif

uniform float shadingShiftFactor;
uniform float shadingToonyFactor;

#ifdef USE_SHADINGSHIFTTEXTURE
  uniform sampler2D shadingShiftTexture;
  uniform mat3 shadingShiftTextureUvTransform;
  uniform float shadingShiftTextureScale;
#endif

uniform float giEqualizationFactor;

uniform vec3 parametricRimColorFactor;
#ifdef USE_RIMMULTIPLYTEXTURE
  uniform sampler2D rimMultiplyTexture;
  uniform mat3 rimMultiplyTextureUvTransform;
#endif
uniform float rimLightingMixFactor;
uniform float parametricRimFresnelPowerFactor;
uniform float parametricRimLiftFactor;

#ifdef USE_MATCAPTEXTURE
  uniform vec3 matcapFactor;
  uniform sampler2D matcapTexture;
  uniform mat3 matcapTextureUvTransform;
#endif

uniform vec3 emissive;
uniform float emissiveIntensity;

uniform vec3 outlineColorFactor;
uniform float outlineLightingMixFactor;

#ifdef USE_UVANIMATIONMASKTEXTURE
  uniform sampler2D uvAnimationMaskTexture;
  uniform mat3 uvAnimationMaskTextureUvTransform;
#endif

uniform float uvAnimationScrollXOffset;
uniform float uvAnimationScrollYOffset;
uniform float uvAnimationRotationPhase;

#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>

// #include <uv_pars_fragment>
#if ( defined( MTOON_USE_UV ) && !defined( MTOON_UVS_VERTEX_ONLY ) )
  varying vec2 vUv;
#endif

// #include <uv2_pars_fragment>
// COMAPT: pre-r151 uses uv2 for lightMap and aoMap
#if THREE_VRM_THREE_REVISION < 151
  #if defined( USE_LIGHTMAP ) || defined( USE_AOMAP )
    varying vec2 vUv2;
  #endif
#endif

#include <map_pars_fragment>

#ifdef USE_MAP
  uniform mat3 mapUvTransform;
#endif

// #include <alphamap_pars_fragment>

#include <alphatest_pars_fragment>

#include <aomap_pars_fragment>
// #include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>

#ifdef USE_EMISSIVEMAP
  uniform mat3 emissiveMapUvTransform;
#endif

// #include <envmap_common_pars_fragment>
// #include <envmap_pars_fragment>
// #include <cube_uv_reflection_fragment>
#include <fog_pars_fragment>

// #include <bsdfs>
// COMPAT: pre-r151 doesn't have BRDF_Lambert in <common>
#if THREE_VRM_THREE_REVISION < 151
  vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
    return RECIPROCAL_PI * diffuseColor;
  }
#endif

#include <lights_pars_begin>

#include <normal_pars_fragment>

// #include <lights_phong_pars_fragment>
varying vec3 vViewPosition;

struct MToonMaterial {
  vec3 diffuseColor;
  vec3 shadeColor;
  float shadingShift;
};

float linearstep( float a, float b, float t ) {
  return clamp( ( t - a ) / ( b - a ), 0.0, 1.0 );
}

/**
 * Convert NdotL into toon shading factor using shadingShift and shadingToony
 */
float getShading(
  const in float dotNL,
  const in float shadow,
  const in float shadingShift
) {
  float shading = dotNL;
  shading = shading + shadingShift;
  shading = linearstep( -1.0 + shadingToonyFactor, 1.0 - shadingToonyFactor, shading );
  shading *= shadow;
  return shading;
}

/**
 * Mix diffuseColor and shadeColor using shading factor and light color
 */
vec3 getDiffuse(
  const in MToonMaterial material,
  const in float shading,
  in vec3 lightColor
) {
  #ifdef DEBUG_LITSHADERATE
    return vec3( BRDF_Lambert( shading * lightColor ) );
  #endif

  vec3 col = lightColor * BRDF_Lambert( mix( material.shadeColor, material.diffuseColor, shading ) );

  // The "comment out if you want to PBR absolutely" line
  #ifdef V0_COMPAT_SHADE
    col = min( col, material.diffuseColor );
  #endif

  return col;
}

// COMPAT: pre-r156 uses a struct GeometricContext
#if THREE_VRM_THREE_REVISION >= 157
  void RE_Direct_MToon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in MToonMaterial material, const in float shadow, inout ReflectedLight reflectedLight ) {
    float dotNL = clamp( dot( geometryNormal, directLight.direction ), -1.0, 1.0 );
    vec3 irradiance = directLight.color;

    // directSpecular will be used for rim lighting, not an actual specular
    reflectedLight.directSpecular += irradiance;

    irradiance *= dotNL;

    float shading = getShading( dotNL, shadow, material.shadingShift );

    // toon shaded diffuse
    reflectedLight.directDiffuse += getDiffuse( material, shading, directLight.color );
  }

  void RE_IndirectDiffuse_MToon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in MToonMaterial material, inout ReflectedLight reflectedLight ) {
    // indirect diffuse will use diffuseColor, no shadeColor involved
    reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );

    // directSpecular will be used for rim lighting, not an actual specular
    reflectedLight.directSpecular += irradiance;
  }
#else
  void RE_Direct_MToon( const in IncidentLight directLight, const in GeometricContext geometry, const in MToonMaterial material, const in float shadow, inout ReflectedLight reflectedLight ) {
    float dotNL = clamp( dot( geometry.normal, directLight.direction ), -1.0, 1.0 );
    vec3 irradiance = directLight.color;

    // directSpecular will be used for rim lighting, not an actual specular
    reflectedLight.directSpecular += irradiance;

    irradiance *= dotNL;

    float shading = getShading( dotNL, shadow, material.shadingShift );

    // toon shaded diffuse
    reflectedLight.directDiffuse += getDiffuse( material, shading, directLight.color );
  }

  void RE_IndirectDiffuse_MToon( const in vec3 irradiance, const in GeometricContext geometry, const in MToonMaterial material, inout ReflectedLight reflectedLight ) {
    // indirect diffuse will use diffuseColor, no shadeColor involved
    reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );

    // directSpecular will be used for rim lighting, not an actual specular
    reflectedLight.directSpecular += irradiance;
  }
#endif

#define RE_Direct RE_Direct_MToon
#define RE_IndirectDiffuse RE_IndirectDiffuse_MToon
#define Material_LightProbeLOD( material ) (0)

#include <shadowmap_pars_fragment>
// #include <bumpmap_pars_fragment>

// #include <normalmap_pars_fragment>
#ifdef USE_NORMALMAP

  uniform sampler2D normalMap;
  uniform mat3 normalMapUvTransform;
  uniform vec2 normalScale;

#endif

// COMPAT: pre-r151
// USE_NORMALMAP_OBJECTSPACE used to be OBJECTSPACE_NORMALMAP in pre-r151
#if defined( USE_NORMALMAP_OBJECTSPACE ) || defined( OBJECTSPACE_NORMALMAP )

  uniform mat3 normalMatrix;

#endif

// COMPAT: pre-r151
// USE_NORMALMAP_TANGENTSPACE used to be TANGENTSPACE_NORMALMAP in pre-r151
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( TANGENTSPACE_NORMALMAP ) )

  // Per-Pixel Tangent Space Normal Mapping
  // http://hacksoflife.blogspot.ch/2009/11/per-pixel-tangent-space-normal-mapping.html

  // three-vrm specific change: it requires \`uv\` as an input in order to support uv scrolls

  // Temporary compat against shader change @ Three.js r126, r151
  #if THREE_VRM_THREE_REVISION >= 151

    mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {

      vec3 q0 = dFdx( eye_pos.xyz );
      vec3 q1 = dFdy( eye_pos.xyz );
      vec2 st0 = dFdx( uv.st );
      vec2 st1 = dFdy( uv.st );

      vec3 N = surf_norm;

      vec3 q1perp = cross( q1, N );
      vec3 q0perp = cross( N, q0 );

      vec3 T = q1perp * st0.x + q0perp * st1.x;
      vec3 B = q1perp * st0.y + q0perp * st1.y;

      float det = max( dot( T, T ), dot( B, B ) );
      float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );

      return mat3( T * scale, B * scale, N );

    }

  #else

    vec3 perturbNormal2Arb( vec2 uv, vec3 eye_pos, vec3 surf_norm, vec3 mapN, float faceDirection ) {

      vec3 q0 = vec3( dFdx( eye_pos.x ), dFdx( eye_pos.y ), dFdx( eye_pos.z ) );
      vec3 q1 = vec3( dFdy( eye_pos.x ), dFdy( eye_pos.y ), dFdy( eye_pos.z ) );
      vec2 st0 = dFdx( uv.st );
      vec2 st1 = dFdy( uv.st );

      vec3 N = normalize( surf_norm );

      vec3 q1perp = cross( q1, N );
      vec3 q0perp = cross( N, q0 );

      vec3 T = q1perp * st0.x + q0perp * st1.x;
      vec3 B = q1perp * st0.y + q0perp * st1.y;

      // three-vrm specific change: Workaround for the issue that happens when delta of uv = 0.0
      // TODO: Is this still required? Or shall I make a PR about it?
      if ( length( T ) == 0.0 || length( B ) == 0.0 ) {
        return surf_norm;
      }

      float det = max( dot( T, T ), dot( B, B ) );
      float scale = ( det == 0.0 ) ? 0.0 : faceDirection * inversesqrt( det );

      return normalize( T * ( mapN.x * scale ) + B * ( mapN.y * scale ) + N * mapN.z );

    }

  #endif

#endif

// #include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>

// == post correction ==========================================================
void postCorrection() {
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
  #include <premultiplied_alpha_fragment>
  #include <dithering_fragment>
}

// == main procedure ===========================================================
void main() {
  #include <clipping_planes_fragment>

  vec2 uv = vec2(0.5, 0.5);

  #if ( defined( MTOON_USE_UV ) && !defined( MTOON_UVS_VERTEX_ONLY ) )
    uv = vUv;

    float uvAnimMask = 1.0;
    #ifdef USE_UVANIMATIONMASKTEXTURE
      vec2 uvAnimationMaskTextureUv = ( uvAnimationMaskTextureUvTransform * vec3( uv, 1 ) ).xy;
      uvAnimMask = texture2D( uvAnimationMaskTexture, uvAnimationMaskTextureUv ).b;
    #endif

    float uvRotCos = cos( uvAnimationRotationPhase * uvAnimMask );
    float uvRotSin = sin( uvAnimationRotationPhase * uvAnimMask );
    uv = mat2( uvRotCos, -uvRotSin, uvRotSin, uvRotCos ) * ( uv - 0.5 ) + 0.5;
    uv = uv + vec2( uvAnimationScrollXOffset, uvAnimationScrollYOffset ) * uvAnimMask;
  #endif

  #ifdef DEBUG_UV
    gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
    #if ( defined( MTOON_USE_UV ) && !defined( MTOON_UVS_VERTEX_ONLY ) )
      gl_FragColor = vec4( uv, 0.0, 1.0 );
    #endif
    return;
  #endif

  vec4 diffuseColor = vec4( litFactor, opacity );
  ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
  vec3 totalEmissiveRadiance = emissive * emissiveIntensity;

  #include <logdepthbuf_fragment>

  // #include <map_fragment>
  #ifdef USE_MAP
    vec2 mapUv = ( mapUvTransform * vec3( uv, 1 ) ).xy;
    vec4 sampledDiffuseColor = texture2D( map, mapUv );
    #ifdef DECODE_VIDEO_TEXTURE
      sampledDiffuseColor = vec4( mix( pow( sampledDiffuseColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), sampledDiffuseColor.rgb * 0.0773993808, vec3( lessThanEqual( sampledDiffuseColor.rgb, vec3( 0.04045 ) ) ) ), sampledDiffuseColor.w );
    #endif
    diffuseColor *= sampledDiffuseColor;
  #endif

  // #include <color_fragment>
  #if ( defined( USE_COLOR ) && !defined( IGNORE_VERTEX_COLOR ) )
    diffuseColor.rgb *= vColor;
  #endif

  // #include <alphamap_fragment>

  #include <alphatest_fragment>

  // #include <specularmap_fragment>

  // #include <normal_fragment_begin>
  float faceDirection = gl_FrontFacing ? 1.0 : -1.0;

  #ifdef FLAT_SHADED

    vec3 fdx = dFdx( vViewPosition );
    vec3 fdy = dFdy( vViewPosition );
    vec3 normal = normalize( cross( fdx, fdy ) );

  #else

    vec3 normal = normalize( vNormal );

    #ifdef DOUBLE_SIDED

      normal *= faceDirection;

    #endif

  #endif

  #ifdef USE_NORMALMAP

    vec2 normalMapUv = ( normalMapUvTransform * vec3( uv, 1 ) ).xy;

  #endif

  #ifdef USE_NORMALMAP_TANGENTSPACE

    #ifdef USE_TANGENT

      mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );

    #else

      mat3 tbn = getTangentFrame( - vViewPosition, normal, normalMapUv );

    #endif

    #if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )

      tbn[0] *= faceDirection;
      tbn[1] *= faceDirection;

    #endif

  #endif

  #ifdef USE_CLEARCOAT_NORMALMAP

    #ifdef USE_TANGENT

      mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );

    #else

      mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );

    #endif

    #if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )

      tbn2[0] *= faceDirection;
      tbn2[1] *= faceDirection;

    #endif

  #endif

  // non perturbed normal for clearcoat among others

  vec3 nonPerturbedNormal = normal;

  #ifdef OUTLINE
    normal *= -1.0;
  #endif

  // #include <normal_fragment_maps>

  // COMPAT: pre-r151
  // USE_NORMALMAP_OBJECTSPACE used to be OBJECTSPACE_NORMALMAP in pre-r151
  #if defined( USE_NORMALMAP_OBJECTSPACE ) || defined( OBJECTSPACE_NORMALMAP )

    normal = texture2D( normalMap, normalMapUv ).xyz * 2.0 - 1.0; // overrides both flatShading and attribute normals

    #ifdef FLIP_SIDED

      normal = - normal;

    #endif

    #ifdef DOUBLE_SIDED

      normal = normal * faceDirection;

    #endif

    normal = normalize( normalMatrix * normal );

  // COMPAT: pre-r151
  // USE_NORMALMAP_TANGENTSPACE used to be TANGENTSPACE_NORMALMAP in pre-r151
  #elif defined( USE_NORMALMAP_TANGENTSPACE ) || defined( TANGENTSPACE_NORMALMAP )

    vec3 mapN = texture2D( normalMap, normalMapUv ).xyz * 2.0 - 1.0;
    mapN.xy *= normalScale;

    // COMPAT: pre-r151
    #if THREE_VRM_THREE_REVISION >= 151 || defined( USE_TANGENT )

      normal = normalize( tbn * mapN );

    #else

      normal = perturbNormal2Arb( uv, -vViewPosition, normal, mapN, faceDirection );

    #endif

  #endif

  // #include <emissivemap_fragment>
  #ifdef USE_EMISSIVEMAP
    vec2 emissiveMapUv = ( emissiveMapUvTransform * vec3( uv, 1 ) ).xy;
    totalEmissiveRadiance *= texture2D( emissiveMap, emissiveMapUv ).rgb;
  #endif

  #ifdef DEBUG_NORMAL
    gl_FragColor = vec4( 0.5 + 0.5 * normal, 1.0 );
    return;
  #endif

  // -- MToon: lighting --------------------------------------------------------
  // accumulation
  // #include <lights_phong_fragment>
  MToonMaterial material;

  material.diffuseColor = diffuseColor.rgb;

  material.shadeColor = shadeColorFactor;
  #ifdef USE_SHADEMULTIPLYTEXTURE
    vec2 shadeMultiplyTextureUv = ( shadeMultiplyTextureUvTransform * vec3( uv, 1 ) ).xy;
    material.shadeColor *= texture2D( shadeMultiplyTexture, shadeMultiplyTextureUv ).rgb;
  #endif

  #if ( defined( USE_COLOR ) && !defined( IGNORE_VERTEX_COLOR ) )
    material.shadeColor.rgb *= vColor;
  #endif

  material.shadingShift = shadingShiftFactor;
  #ifdef USE_SHADINGSHIFTTEXTURE
    vec2 shadingShiftTextureUv = ( shadingShiftTextureUvTransform * vec3( uv, 1 ) ).xy;
    material.shadingShift += texture2D( shadingShiftTexture, shadingShiftTextureUv ).r * shadingShiftTextureScale;
  #endif

  // #include <lights_fragment_begin>

  // MToon Specific changes:
  // Since we want to take shadows into account of shading instead of irradiance,
  // we had to modify the codes that multiplies the results of shadowmap into color of direct lights.

  // COMPAT: pre-r156 uses a struct GeometricContext
  #if THREE_VRM_THREE_REVISION >= 157
    vec3 geometryPosition = - vViewPosition;
    vec3 geometryNormal = normal;
    vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );

    vec3 geometryClearcoatNormal;

    #ifdef USE_CLEARCOAT

      geometryClearcoatNormal = clearcoatNormal;

    #endif
  #else
    GeometricContext geometry;

    geometry.position = - vViewPosition;
    geometry.normal = normal;
    geometry.viewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );

    #ifdef USE_CLEARCOAT

      geometry.clearcoatNormal = clearcoatNormal;

    #endif
  #endif

  IncidentLight directLight;

  // since these variables will be used in unrolled loop, we have to define in prior
  float shadow;

  #if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )

    PointLight pointLight;
    #if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
    PointLightShadow pointLightShadow;
    #endif

    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {

      pointLight = pointLights[ i ];

      // COMPAT: pre-r156 uses a struct GeometricContext
      #if THREE_VRM_THREE_REVISION >= 157
        getPointLightInfo( pointLight, geometryPosition, directLight );
      #else
        getPointLightInfo( pointLight, geometry, directLight );
      #endif

      shadow = 1.0;
      #if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
      pointLightShadow = pointLightShadows[ i ];
      // COMPAT: pre-r166
      // r166 introduced shadowIntensity
      #if THREE_VRM_THREE_REVISION >= 166
        shadow = all( bvec2( directLight.visible, receiveShadow ) ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
      #else
        shadow = all( bvec2( directLight.visible, receiveShadow ) ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
      #endif
      #endif

      // COMPAT: pre-r156 uses a struct GeometricContext
      #if THREE_VRM_THREE_REVISION >= 157
        RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, shadow, reflectedLight );
      #else
        RE_Direct( directLight, geometry, material, shadow, reflectedLight );
      #endif

    }
    #pragma unroll_loop_end

  #endif

  #if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )

    SpotLight spotLight;
    // COMPAT: pre-r144 uses NUM_SPOT_LIGHT_SHADOWS, r144+ uses NUM_SPOT_LIGHT_COORDS
    #if THREE_VRM_THREE_REVISION >= 144
      #if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_COORDS > 0
      SpotLightShadow spotLightShadow;
      #endif
    #elif defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
    SpotLightShadow spotLightShadow;
    #endif

    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {

      spotLight = spotLights[ i ];

      // COMPAT: pre-r156 uses a struct GeometricContext
      #if THREE_VRM_THREE_REVISION >= 157
        getSpotLightInfo( spotLight, geometryPosition, directLight );
      #else
        getSpotLightInfo( spotLight, geometry, directLight );
      #endif

      shadow = 1.0;
      // COMPAT: pre-r144 uses NUM_SPOT_LIGHT_SHADOWS and vSpotShadowCoord, r144+ uses NUM_SPOT_LIGHT_COORDS and vSpotLightCoord
      // COMPAT: pre-r166 does not have shadowIntensity, r166+ has shadowIntensity
      #if THREE_VRM_THREE_REVISION >= 166
        #if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_COORDS )
        spotLightShadow = spotLightShadows[ i ];
        shadow = all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
        #endif
      #elif THREE_VRM_THREE_REVISION >= 144
        #if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_COORDS )
        spotLightShadow = spotLightShadows[ i ];
        shadow = all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
        #endif
      #elif defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
      spotLightShadow = spotLightShadows[ i ];
      shadow = all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotShadowCoord[ i ] ) : 1.0;
      #endif

      // COMPAT: pre-r156 uses a struct GeometricContext
      #if THREE_VRM_THREE_REVISION >= 157
        RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, shadow, reflectedLight );
      #else
        RE_Direct( directLight, geometry, material, shadow, reflectedLight );
      #endif

    }
    #pragma unroll_loop_end

  #endif

  #if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )

    DirectionalLight directionalLight;
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    DirectionalLightShadow directionalLightShadow;
    #endif

    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {

      directionalLight = directionalLights[ i ];

      // COMPAT: pre-r156 uses a struct GeometricContext
      #if THREE_VRM_THREE_REVISION >= 157
        getDirectionalLightInfo( directionalLight, directLight );
      #else
        getDirectionalLightInfo( directionalLight, geometry, directLight );
      #endif

      shadow = 1.0;
      #if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
      directionalLightShadow = directionalLightShadows[ i ];
      // COMPAT: pre-r166
      // r166 introduced shadowIntensity
      #if THREE_VRM_THREE_REVISION >= 166
        shadow = all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
      #else
        shadow = all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
      #endif
      #endif

      // COMPAT: pre-r156 uses a struct GeometricContext
      #if THREE_VRM_THREE_REVISION >= 157
        RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, shadow, reflectedLight );
      #else
        RE_Direct( directLight, geometry, material, shadow, reflectedLight );
      #endif

    }
    #pragma unroll_loop_end

  #endif

  // #if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )

  //   RectAreaLight rectAreaLight;

  //   #pragma unroll_loop_start
  //   for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {

  //     rectAreaLight = rectAreaLights[ i ];
  //     RE_Direct_RectArea( rectAreaLight, geometry, material, reflectedLight );

  //   }
  //   #pragma unroll_loop_end

  // #endif

  #if defined( RE_IndirectDiffuse )

    vec3 iblIrradiance = vec3( 0.0 );

    vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );

    // COMPAT: pre-r156 uses a struct GeometricContext
    // COMPAT: pre-r156 doesn't have a define USE_LIGHT_PROBES
    #if THREE_VRM_THREE_REVISION >= 157
      #if defined( USE_LIGHT_PROBES )
        irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
      #endif
    #else
      irradiance += getLightProbeIrradiance( lightProbe, geometry.normal );
    #endif

    #if ( NUM_HEMI_LIGHTS > 0 )

      #pragma unroll_loop_start
      for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {

        // COMPAT: pre-r156 uses a struct GeometricContext
        #if THREE_VRM_THREE_REVISION >= 157
          irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
        #else
          irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometry.normal );
        #endif

      }
      #pragma unroll_loop_end

    #endif

  #endif

  // #if defined( RE_IndirectSpecular )

  //   vec3 radiance = vec3( 0.0 );
  //   vec3 clearcoatRadiance = vec3( 0.0 );

  // #endif

  #include <lights_fragment_maps>
  #include <lights_fragment_end>

  // modulation
  #include <aomap_fragment>

  vec3 col = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;

  #ifdef DEBUG_LITSHADERATE
    gl_FragColor = vec4( col, diffuseColor.a );
    postCorrection();
    return;
  #endif

  // -- MToon: rim lighting -----------------------------------------
  vec3 viewDir = normalize( vViewPosition );

  #ifndef PHYSICALLY_CORRECT_LIGHTS
    reflectedLight.directSpecular /= PI;
  #endif
  vec3 rimMix = mix( vec3( 1.0 ), reflectedLight.directSpecular, rimLightingMixFactor );

  vec3 rim = parametricRimColorFactor * pow( saturate( 1.0 - dot( viewDir, normal ) + parametricRimLiftFactor ), parametricRimFresnelPowerFactor );

  #ifdef USE_MATCAPTEXTURE
    {
      vec3 x = normalize( vec3( viewDir.z, 0.0, -viewDir.x ) );
      vec3 y = cross( viewDir, x ); // guaranteed to be normalized
      vec2 sphereUv = 0.5 + 0.5 * vec2( dot( x, normal ), -dot( y, normal ) );
      sphereUv = ( matcapTextureUvTransform * vec3( sphereUv, 1 ) ).xy;
      vec3 matcap = texture2D( matcapTexture, sphereUv ).rgb;
      rim += matcapFactor * matcap;
    }
  #endif

  #ifdef USE_RIMMULTIPLYTEXTURE
    vec2 rimMultiplyTextureUv = ( rimMultiplyTextureUvTransform * vec3( uv, 1 ) ).xy;
    rim *= texture2D( rimMultiplyTexture, rimMultiplyTextureUv ).rgb;
  #endif

  col += rimMix * rim;

  // -- MToon: Emission --------------------------------------------------------
  col += totalEmissiveRadiance;

  // #include <envmap_fragment>

  // -- Almost done! -----------------------------------------------------------
  #if defined( OUTLINE )
    col = outlineColorFactor.rgb * mix( vec3( 1.0 ), col, outlineLightingMixFactor );
  #endif

  #ifdef OPAQUE
    diffuseColor.a = 1.0;
  #endif

  gl_FragColor = vec4( col, diffuseColor.a );
  postCorrection();
}
`,Io={None:"none"},Dn={None:"none",ScreenCoordinates:"screenCoordinates"},Co={3e3:"",3001:"srgb"};function ct(t){return parseInt(Je,10)>=152?t.colorSpace:Co[t.encoding]}var Oo=class extends wr{constructor(t={}){var e;super({vertexShader:Lo,fragmentShader:bo}),this.uvAnimationScrollXSpeedFactor=0,this.uvAnimationScrollYSpeedFactor=0,this.uvAnimationRotationSpeedFactor=0,this.fog=!0,this.normalMapType=Tr,this._ignoreVertexColor=!0,this._v0CompatShade=!1,this._debugMode=Io.None,this._outlineWidthMode=Dn.None,this._isOutline=!1,t.transparentWithZWrite&&(t.depthWrite=!0),delete t.transparentWithZWrite,t.fog=!0,t.lights=!0,t.clipping=!0,this.uniforms=Rr.merge([Re.common,Re.normalmap,Re.emissivemap,Re.fog,Re.lights,{litFactor:{value:new $(1,1,1)},mapUvTransform:{value:new ne},colorAlpha:{value:1},normalMapUvTransform:{value:new ne},shadeColorFactor:{value:new $(0,0,0)},shadeMultiplyTexture:{value:null},shadeMultiplyTextureUvTransform:{value:new ne},shadingShiftFactor:{value:0},shadingShiftTexture:{value:null},shadingShiftTextureUvTransform:{value:new ne},shadingShiftTextureScale:{value:1},shadingToonyFactor:{value:.9},giEqualizationFactor:{value:.9},matcapFactor:{value:new $(1,1,1)},matcapTexture:{value:null},matcapTextureUvTransform:{value:new ne},parametricRimColorFactor:{value:new $(0,0,0)},rimMultiplyTexture:{value:null},rimMultiplyTextureUvTransform:{value:new ne},rimLightingMixFactor:{value:1},parametricRimFresnelPowerFactor:{value:5},parametricRimLiftFactor:{value:0},emissive:{value:new $(0,0,0)},emissiveIntensity:{value:1},emissiveMapUvTransform:{value:new ne},outlineWidthMultiplyTexture:{value:null},outlineWidthMultiplyTextureUvTransform:{value:new ne},outlineWidthFactor:{value:0},outlineColorFactor:{value:new $(0,0,0)},outlineLightingMixFactor:{value:1},uvAnimationMaskTexture:{value:null},uvAnimationMaskTextureUvTransform:{value:new ne},uvAnimationScrollXOffset:{value:0},uvAnimationScrollYOffset:{value:0},uvAnimationRotationPhase:{value:0}},(e=t.uniforms)!=null?e:{}]),this.setValues(t),this._uploadUniformsWorkaround(),this.customProgramCacheKey=()=>[...Object.entries(this._generateDefines()).map(([n,i])=>`${n}:${i}`),this.matcapTexture?`matcapTextureColorSpace:${ct(this.matcapTexture)}`:"",this.shadeMultiplyTexture?`shadeMultiplyTextureColorSpace:${ct(this.shadeMultiplyTexture)}`:"",this.rimMultiplyTexture?`rimMultiplyTextureColorSpace:${ct(this.rimMultiplyTexture)}`:""].join(","),this.onBeforeCompile=n=>{const i=parseInt(Je,10),r=Object.entries(Fn(Fn({},this._generateDefines()),this.defines)).filter(([o,s])=>!!s).map(([o,s])=>`#define ${o} ${s}`).join(`
`)+`
`;n.vertexShader=r+n.vertexShader,n.fragmentShader=r+n.fragmentShader,i<154&&(n.fragmentShader=n.fragmentShader.replace("#include <colorspace_fragment>","#include <encodings_fragment>"))}}get color(){return this.uniforms.litFactor.value}set color(t){this.uniforms.litFactor.value=t}get map(){return this.uniforms.map.value}set map(t){this.uniforms.map.value=t}get normalMap(){return this.uniforms.normalMap.value}set normalMap(t){this.uniforms.normalMap.value=t}get normalScale(){return this.uniforms.normalScale.value}set normalScale(t){this.uniforms.normalScale.value=t}get emissive(){return this.uniforms.emissive.value}set emissive(t){this.uniforms.emissive.value=t}get emissiveIntensity(){return this.uniforms.emissiveIntensity.value}set emissiveIntensity(t){this.uniforms.emissiveIntensity.value=t}get emissiveMap(){return this.uniforms.emissiveMap.value}set emissiveMap(t){this.uniforms.emissiveMap.value=t}get shadeColorFactor(){return this.uniforms.shadeColorFactor.value}set shadeColorFactor(t){this.uniforms.shadeColorFactor.value=t}get shadeMultiplyTexture(){return this.uniforms.shadeMultiplyTexture.value}set shadeMultiplyTexture(t){this.uniforms.shadeMultiplyTexture.value=t}get shadingShiftFactor(){return this.uniforms.shadingShiftFactor.value}set shadingShiftFactor(t){this.uniforms.shadingShiftFactor.value=t}get shadingShiftTexture(){return this.uniforms.shadingShiftTexture.value}set shadingShiftTexture(t){this.uniforms.shadingShiftTexture.value=t}get shadingShiftTextureScale(){return this.uniforms.shadingShiftTextureScale.value}set shadingShiftTextureScale(t){this.uniforms.shadingShiftTextureScale.value=t}get shadingToonyFactor(){return this.uniforms.shadingToonyFactor.value}set shadingToonyFactor(t){this.uniforms.shadingToonyFactor.value=t}get giEqualizationFactor(){return this.uniforms.giEqualizationFactor.value}set giEqualizationFactor(t){this.uniforms.giEqualizationFactor.value=t}get matcapFactor(){return this.uniforms.matcapFactor.value}set matcapFactor(t){this.uniforms.matcapFactor.value=t}get matcapTexture(){return this.uniforms.matcapTexture.value}set matcapTexture(t){this.uniforms.matcapTexture.value=t}get parametricRimColorFactor(){return this.uniforms.parametricRimColorFactor.value}set parametricRimColorFactor(t){this.uniforms.parametricRimColorFactor.value=t}get rimMultiplyTexture(){return this.uniforms.rimMultiplyTexture.value}set rimMultiplyTexture(t){this.uniforms.rimMultiplyTexture.value=t}get rimLightingMixFactor(){return this.uniforms.rimLightingMixFactor.value}set rimLightingMixFactor(t){this.uniforms.rimLightingMixFactor.value=t}get parametricRimFresnelPowerFactor(){return this.uniforms.parametricRimFresnelPowerFactor.value}set parametricRimFresnelPowerFactor(t){this.uniforms.parametricRimFresnelPowerFactor.value=t}get parametricRimLiftFactor(){return this.uniforms.parametricRimLiftFactor.value}set parametricRimLiftFactor(t){this.uniforms.parametricRimLiftFactor.value=t}get outlineWidthMultiplyTexture(){return this.uniforms.outlineWidthMultiplyTexture.value}set outlineWidthMultiplyTexture(t){this.uniforms.outlineWidthMultiplyTexture.value=t}get outlineWidthFactor(){return this.uniforms.outlineWidthFactor.value}set outlineWidthFactor(t){this.uniforms.outlineWidthFactor.value=t}get outlineColorFactor(){return this.uniforms.outlineColorFactor.value}set outlineColorFactor(t){this.uniforms.outlineColorFactor.value=t}get outlineLightingMixFactor(){return this.uniforms.outlineLightingMixFactor.value}set outlineLightingMixFactor(t){this.uniforms.outlineLightingMixFactor.value=t}get uvAnimationMaskTexture(){return this.uniforms.uvAnimationMaskTexture.value}set uvAnimationMaskTexture(t){this.uniforms.uvAnimationMaskTexture.value=t}get uvAnimationScrollXOffset(){return this.uniforms.uvAnimationScrollXOffset.value}set uvAnimationScrollXOffset(t){this.uniforms.uvAnimationScrollXOffset.value=t}get uvAnimationScrollYOffset(){return this.uniforms.uvAnimationScrollYOffset.value}set uvAnimationScrollYOffset(t){this.uniforms.uvAnimationScrollYOffset.value=t}get uvAnimationRotationPhase(){return this.uniforms.uvAnimationRotationPhase.value}set uvAnimationRotationPhase(t){this.uniforms.uvAnimationRotationPhase.value=t}get ignoreVertexColor(){return this._ignoreVertexColor}set ignoreVertexColor(t){this._ignoreVertexColor=t,this.needsUpdate=!0}get v0CompatShade(){return this._v0CompatShade}set v0CompatShade(t){this._v0CompatShade=t,this.needsUpdate=!0}get debugMode(){return this._debugMode}set debugMode(t){this._debugMode=t,this.needsUpdate=!0}get outlineWidthMode(){return this._outlineWidthMode}set outlineWidthMode(t){this._outlineWidthMode=t,this.needsUpdate=!0}get isOutline(){return this._isOutline}set isOutline(t){this._isOutline=t,this.needsUpdate=!0}get isMToonMaterial(){return!0}update(t){this._uploadUniformsWorkaround(),this._updateUVAnimation(t)}copy(t){return super.copy(t),this.map=t.map,this.normalMap=t.normalMap,this.emissiveMap=t.emissiveMap,this.shadeMultiplyTexture=t.shadeMultiplyTexture,this.shadingShiftTexture=t.shadingShiftTexture,this.matcapTexture=t.matcapTexture,this.rimMultiplyTexture=t.rimMultiplyTexture,this.outlineWidthMultiplyTexture=t.outlineWidthMultiplyTexture,this.uvAnimationMaskTexture=t.uvAnimationMaskTexture,this.normalMapType=t.normalMapType,this.uvAnimationScrollXSpeedFactor=t.uvAnimationScrollXSpeedFactor,this.uvAnimationScrollYSpeedFactor=t.uvAnimationScrollYSpeedFactor,this.uvAnimationRotationSpeedFactor=t.uvAnimationRotationSpeedFactor,this.ignoreVertexColor=t.ignoreVertexColor,this.v0CompatShade=t.v0CompatShade,this.debugMode=t.debugMode,this.outlineWidthMode=t.outlineWidthMode,this.isOutline=t.isOutline,this.needsUpdate=!0,this}_updateUVAnimation(t){this.uniforms.uvAnimationScrollXOffset.value+=t*this.uvAnimationScrollXSpeedFactor,this.uniforms.uvAnimationScrollYOffset.value+=t*this.uvAnimationScrollYSpeedFactor,this.uniforms.uvAnimationRotationPhase.value+=t*this.uvAnimationRotationSpeedFactor,this.uniforms.alphaTest.value=this.alphaTest,this.uniformsNeedUpdate=!0}_uploadUniformsWorkaround(){this.uniforms.opacity.value=this.opacity,this._updateTextureMatrix(this.uniforms.map,this.uniforms.mapUvTransform),this._updateTextureMatrix(this.uniforms.normalMap,this.uniforms.normalMapUvTransform),this._updateTextureMatrix(this.uniforms.emissiveMap,this.uniforms.emissiveMapUvTransform),this._updateTextureMatrix(this.uniforms.shadeMultiplyTexture,this.uniforms.shadeMultiplyTextureUvTransform),this._updateTextureMatrix(this.uniforms.shadingShiftTexture,this.uniforms.shadingShiftTextureUvTransform),this._updateTextureMatrix(this.uniforms.matcapTexture,this.uniforms.matcapTextureUvTransform),this._updateTextureMatrix(this.uniforms.rimMultiplyTexture,this.uniforms.rimMultiplyTextureUvTransform),this._updateTextureMatrix(this.uniforms.outlineWidthMultiplyTexture,this.uniforms.outlineWidthMultiplyTextureUvTransform),this._updateTextureMatrix(this.uniforms.uvAnimationMaskTexture,this.uniforms.uvAnimationMaskTextureUvTransform),this.uniformsNeedUpdate=!0}_generateDefines(){const t=parseInt(Je,10),e=this.outlineWidthMultiplyTexture!==null,n=this.map!==null||this.normalMap!==null||this.emissiveMap!==null||this.shadeMultiplyTexture!==null||this.shadingShiftTexture!==null||this.rimMultiplyTexture!==null||this.uvAnimationMaskTexture!==null;return{THREE_VRM_THREE_REVISION:t,OUTLINE:this._isOutline,MTOON_USE_UV:e||n,MTOON_UVS_VERTEX_ONLY:e&&!n,V0_COMPAT_SHADE:this._v0CompatShade,USE_SHADEMULTIPLYTEXTURE:this.shadeMultiplyTexture!==null,USE_SHADINGSHIFTTEXTURE:this.shadingShiftTexture!==null,USE_MATCAPTEXTURE:this.matcapTexture!==null,USE_RIMMULTIPLYTEXTURE:this.rimMultiplyTexture!==null,USE_OUTLINEWIDTHMULTIPLYTEXTURE:this._isOutline&&this.outlineWidthMultiplyTexture!==null,USE_UVANIMATIONMASKTEXTURE:this.uvAnimationMaskTexture!==null,IGNORE_VERTEX_COLOR:this._ignoreVertexColor===!0,DEBUG_NORMAL:this._debugMode==="normal",DEBUG_LITSHADERATE:this._debugMode==="litShadeRate",DEBUG_UV:this._debugMode==="uv",OUTLINE_WIDTH_SCREEN:this._isOutline&&this._outlineWidthMode===Dn.ScreenCoordinates}}_updateTextureMatrix(t,e){t.value&&(t.value.matrixAutoUpdate&&t.value.updateMatrix(),e.value.copy(t.value.matrix))}},Uo=new Set(["1.0","1.0-beta"]),Ti=class Ze{get name(){return Ze.EXTENSION_NAME}constructor(e,n={}){var i,r,o,s;this.parser=e,this.materialType=(i=n.materialType)!=null?i:Oo,this.renderOrderOffset=(r=n.renderOrderOffset)!=null?r:0,this.v0CompatShade=(o=n.v0CompatShade)!=null?o:!1,this.debugMode=(s=n.debugMode)!=null?s:"none",this._mToonMaterialSet=new Set}beforeRoot(){return pe(this,null,function*(){this._removeUnlitExtensionIfMToonExists()})}afterRoot(e){return pe(this,null,function*(){e.userData.vrmMToonMaterials=Array.from(this._mToonMaterialSet)})}getMaterialType(e){return this._getMToonExtension(e)?this.materialType:null}extendMaterialParams(e,n){const i=this._getMToonExtension(e);return i?this._extendMaterialParams(i,n):null}loadMesh(e){return pe(this,null,function*(){var n;const i=this.parser,o=(n=i.json.meshes)==null?void 0:n[e];if(o==null)throw new Error(`MToonMaterialLoaderPlugin: Attempt to use meshes[${e}] of glTF but the mesh doesn't exist`);const s=o.primitives,l=yield i.loadMesh(e);if(s.length===1){const a=l,u=s[0].material;u!=null&&this._setupPrimitive(a,u)}else{const a=l;for(let u=0;u<s.length;u++){const d=a.children[u],h=s[u].material;h!=null&&this._setupPrimitive(d,h)}}return l})}_removeUnlitExtensionIfMToonExists(){const i=this.parser.json.materials;i?.map((r,o)=>{var s;this._getMToonExtension(o)&&((s=r.extensions)!=null&&s.KHR_materials_unlit)&&delete r.extensions.KHR_materials_unlit})}_getMToonExtension(e){var n,i;const s=(n=this.parser.json.materials)==null?void 0:n[e];if(s==null){console.warn(`MToonMaterialLoaderPlugin: Attempt to use materials[${e}] of glTF but the material doesn't exist`);return}const l=(i=s.extensions)==null?void 0:i[Ze.EXTENSION_NAME];if(l==null)return;const a=l.specVersion;if(!Uo.has(a)){console.warn(`MToonMaterialLoaderPlugin: Unknown ${Ze.EXTENSION_NAME} specVersion "${a}"`);return}return l}_extendMaterialParams(e,n){return pe(this,null,function*(){var i;delete n.metalness,delete n.roughness;const r=new Po(this.parser,n);r.assignPrimitive("transparentWithZWrite",e.transparentWithZWrite),r.assignColor("shadeColorFactor",e.shadeColorFactor),r.assignTexture("shadeMultiplyTexture",e.shadeMultiplyTexture,!0),r.assignPrimitive("shadingShiftFactor",e.shadingShiftFactor),r.assignTexture("shadingShiftTexture",e.shadingShiftTexture,!0),r.assignPrimitive("shadingShiftTextureScale",(i=e.shadingShiftTexture)==null?void 0:i.scale),r.assignPrimitive("shadingToonyFactor",e.shadingToonyFactor),r.assignPrimitive("giEqualizationFactor",e.giEqualizationFactor),r.assignColor("matcapFactor",e.matcapFactor),r.assignTexture("matcapTexture",e.matcapTexture,!0),r.assignColor("parametricRimColorFactor",e.parametricRimColorFactor),r.assignTexture("rimMultiplyTexture",e.rimMultiplyTexture,!0),r.assignPrimitive("rimLightingMixFactor",e.rimLightingMixFactor),r.assignPrimitive("parametricRimFresnelPowerFactor",e.parametricRimFresnelPowerFactor),r.assignPrimitive("parametricRimLiftFactor",e.parametricRimLiftFactor),r.assignPrimitive("outlineWidthMode",e.outlineWidthMode),r.assignPrimitive("outlineWidthFactor",e.outlineWidthFactor),r.assignTexture("outlineWidthMultiplyTexture",e.outlineWidthMultiplyTexture,!1),r.assignColor("outlineColorFactor",e.outlineColorFactor),r.assignPrimitive("outlineLightingMixFactor",e.outlineLightingMixFactor),r.assignTexture("uvAnimationMaskTexture",e.uvAnimationMaskTexture,!1),r.assignPrimitive("uvAnimationScrollXSpeedFactor",e.uvAnimationScrollXSpeedFactor),r.assignPrimitive("uvAnimationScrollYSpeedFactor",e.uvAnimationScrollYSpeedFactor),r.assignPrimitive("uvAnimationRotationSpeedFactor",e.uvAnimationRotationSpeedFactor),r.assignPrimitive("v0CompatShade",this.v0CompatShade),r.assignPrimitive("debugMode",this.debugMode),yield r.pending})}_setupPrimitive(e,n){const i=this._getMToonExtension(n);if(i){const r=this._parseRenderOrder(i);e.renderOrder=r+this.renderOrderOffset,this._generateOutline(e),this._addToMaterialSet(e);return}}_shouldGenerateOutline(e){return typeof e.outlineWidthMode=="string"&&e.outlineWidthMode!=="none"&&typeof e.outlineWidthFactor=="number"&&e.outlineWidthFactor>0}_generateOutline(e){const n=e.material;if(!(n instanceof Mr)||!this._shouldGenerateOutline(n))return;e.material=[n];const i=n.clone();i.name+=" (Outline)",i.isOutline=!0,i.side=xr,e.material.push(i);const r=e.geometry,o=r.index?r.index.count:r.attributes.position.count/3;r.addGroup(0,o,0),r.addGroup(0,o,1)}_addToMaterialSet(e){const n=e.material,i=new Set;Array.isArray(n)?n.forEach(r=>i.add(r)):i.add(n);for(const r of i)this._mToonMaterialSet.add(r)}_parseRenderOrder(e){var n;return(e.transparentWithZWrite?0:19)+((n=e.renderQueueOffsetNumber)!=null?n:0)}};Ti.EXTENSION_NAME="VRMC_materials_mtoon";var No=Ti,Vo=(t,e,n)=>new Promise((i,r)=>{var o=a=>{try{l(n.next(a))}catch(u){r(u)}},s=a=>{try{l(n.throw(a))}catch(u){r(u)}},l=a=>a.done?i(a.value):Promise.resolve(a.value).then(o,s);l((n=n.apply(t,e)).next())}),Ri=class bt{get name(){return bt.EXTENSION_NAME}constructor(e){this.parser=e}extendMaterialParams(e,n){return Vo(this,null,function*(){const i=this._getHDREmissiveMultiplierExtension(e);if(i==null)return;console.warn("VRMMaterialsHDREmissiveMultiplierLoaderPlugin: `VRMC_materials_hdr_emissiveMultiplier` is archived. Use `KHR_materials_emissive_strength` instead.");const r=i.emissiveMultiplier;n.emissiveIntensity=r})}_getHDREmissiveMultiplierExtension(e){var n,i;const s=(n=this.parser.json.materials)==null?void 0:n[e];if(s==null){console.warn(`VRMMaterialsHDREmissiveMultiplierLoaderPlugin: Attempt to use materials[${e}] of glTF but the material doesn't exist`);return}const l=(i=s.extensions)==null?void 0:i[bt.EXTENSION_NAME];if(l!=null)return l}};Ri.EXTENSION_NAME="VRMC_materials_hdr_emissiveMultiplier";var Fo=Ri,Do=Object.defineProperty,Bo=Object.defineProperties,ko=Object.getOwnPropertyDescriptors,Bn=Object.getOwnPropertySymbols,Ho=Object.prototype.hasOwnProperty,Wo=Object.prototype.propertyIsEnumerable,kn=(t,e,n)=>e in t?Do(t,e,{enumerable:!0,configurable:!0,writable:!0,value:n}):t[e]=n,ee=(t,e)=>{for(var n in e||(e={}))Ho.call(e,n)&&kn(t,n,e[n]);if(Bn)for(var n of Bn(e))Wo.call(e,n)&&kn(t,n,e[n]);return t},Hn=(t,e)=>Bo(t,ko(e)),zo=(t,e,n)=>new Promise((i,r)=>{var o=a=>{try{l(n.next(a))}catch(u){r(u)}},s=a=>{try{l(n.throw(a))}catch(u){r(u)}},l=a=>a.done?i(a.value):Promise.resolve(a.value).then(o,s);l((n=n.apply(t,e)).next())});function _e(t){return Math.pow(t,2.2)}var jo=class{get name(){return"VRMMaterialsV0CompatPlugin"}constructor(t){var e;this.parser=t,this._renderQueueMapTransparent=new Map,this._renderQueueMapTransparentZWrite=new Map;const n=this.parser.json;n.extensionsUsed=(e=n.extensionsUsed)!=null?e:[],n.extensionsUsed.indexOf("KHR_texture_transform")===-1&&n.extensionsUsed.push("KHR_texture_transform")}beforeRoot(){return zo(this,null,function*(){var t;const e=this.parser.json,n=(t=e.extensions)==null?void 0:t.VRM,i=n?.materialProperties;i&&(this._populateRenderQueueMap(i),i.forEach((r,o)=>{var s,l;const a=(s=e.materials)==null?void 0:s[o];if(a==null){console.warn(`VRMMaterialsV0CompatPlugin: Attempt to use materials[${o}] of glTF but the material doesn't exist`);return}if(r.shader==="VRM/MToon"){const u=this._parseV0MToonProperties(r,a);e.materials[o]=u}else if((l=r.shader)!=null&&l.startsWith("VRM/Unlit")){const u=this._parseV0UnlitProperties(r,a);e.materials[o]=u}else r.shader==="VRM_USE_GLTFSHADER"||console.warn(`VRMMaterialsV0CompatPlugin: Unknown shader: ${r.shader}`)}))})}_parseV0MToonProperties(t,e){var n,i,r,o,s,l,a,u,d,h,c,p,f,m,g,v,M,R,S,y,w,P,T,L,x,E,b,I,N,B,V,O,k,W,D,fe,re,Z,J,H,Y,j,G,ae,X,me,Bt,kt,Ht,Wt,zt,jt,Xt,Gt,Yt;const qt=(i=(n=t.keywordMap)==null?void 0:n._ALPHABLEND_ON)!=null?i:!1,Oi=((r=t.floatProperties)==null?void 0:r._ZWrite)===1&&qt,Ui=this._v0ParseRenderQueue(t),Qt=(s=(o=t.keywordMap)==null?void 0:o._ALPHATEST_ON)!=null?s:!1,Ni=qt?"BLEND":Qt?"MASK":"OPAQUE",Vi=Qt?(a=(l=t.floatProperties)==null?void 0:l._Cutoff)!=null?a:.5:void 0,Fi=((d=(u=t.floatProperties)==null?void 0:u._CullMode)!=null?d:2)===0,ue=this._portTextureTransform(t),Di=((c=(h=t.vectorProperties)==null?void 0:h._Color)!=null?c:[1,1,1,1]).map((on,lr)=>lr===3?on:_e(on)),$t=(p=t.textureProperties)==null?void 0:p._MainTex,Bi=$t!=null?{index:$t,extensions:ee({},ue)}:void 0,ki=(m=(f=t.floatProperties)==null?void 0:f._BumpScale)!=null?m:1,Zt=(g=t.textureProperties)==null?void 0:g._BumpMap,Hi=Zt!=null?{index:Zt,scale:ki,extensions:ee({},ue)}:void 0,Wi=((M=(v=t.vectorProperties)==null?void 0:v._EmissionColor)!=null?M:[0,0,0,1]).map(_e),Jt=(R=t.textureProperties)==null?void 0:R._EmissionMap,zi=Jt!=null?{index:Jt,extensions:ee({},ue)}:void 0,ji=((y=(S=t.vectorProperties)==null?void 0:S._ShadeColor)!=null?y:[.97,.81,.86,1]).map(_e),Kt=(w=t.textureProperties)==null?void 0:w._ShadeTexture,Xi=Kt!=null?{index:Kt,extensions:ee({},ue)}:void 0;let Ne=(T=(P=t.floatProperties)==null?void 0:P._ShadeShift)!=null?T:0,Ve=(x=(L=t.floatProperties)==null?void 0:L._ShadeToony)!=null?x:.9;Ve=U.lerp(Ve,1,.5+.5*Ne),Ne=-Ne-(1-Ve);const en=(b=(E=t.floatProperties)==null?void 0:E._IndirectLightIntensity)!=null?b:.1,Gi=en?1-en:void 0,st=(I=t.textureProperties)==null?void 0:I._SphereAdd,Yi=st!=null?[1,1,1]:void 0,qi=st!=null?{index:st}:void 0,Qi=(B=(N=t.floatProperties)==null?void 0:N._RimLightingMix)!=null?B:0,tn=(V=t.textureProperties)==null?void 0:V._RimTexture,$i=tn!=null?{index:tn,extensions:ee({},ue)}:void 0,Zi=((k=(O=t.vectorProperties)==null?void 0:O._RimColor)!=null?k:[0,0,0,1]).map(_e),Ji=(D=(W=t.floatProperties)==null?void 0:W._RimFresnelPower)!=null?D:1,Ki=(re=(fe=t.floatProperties)==null?void 0:fe._RimLift)!=null?re:0,er=["none","worldCoordinates","screenCoordinates"][(J=(Z=t.floatProperties)==null?void 0:Z._OutlineWidthMode)!=null?J:0];let at=(Y=(H=t.floatProperties)==null?void 0:H._OutlineWidth)!=null?Y:0;at=.01*at;const nn=(j=t.textureProperties)==null?void 0:j._OutlineWidthTexture,tr=nn!=null?{index:nn,extensions:ee({},ue)}:void 0,nr=((ae=(G=t.vectorProperties)==null?void 0:G._OutlineColor)!=null?ae:[0,0,0]).map(_e),ir=((me=(X=t.floatProperties)==null?void 0:X._OutlineColorMode)!=null?me:0)===1?(kt=(Bt=t.floatProperties)==null?void 0:Bt._OutlineLightingMix)!=null?kt:1:0,rn=(Ht=t.textureProperties)==null?void 0:Ht._UvAnimMaskTexture,rr=rn!=null?{index:rn,extensions:ee({},ue)}:void 0,or=(zt=(Wt=t.floatProperties)==null?void 0:Wt._UvAnimScrollX)!=null?zt:0;let Fe=(Xt=(jt=t.floatProperties)==null?void 0:jt._UvAnimScrollY)!=null?Xt:0;Fe!=null&&(Fe=-Fe);const sr=(Yt=(Gt=t.floatProperties)==null?void 0:Gt._UvAnimRotation)!=null?Yt:0,ar={specVersion:"1.0",transparentWithZWrite:Oi,renderQueueOffsetNumber:Ui,shadeColorFactor:ji,shadeMultiplyTexture:Xi,shadingShiftFactor:Ne,shadingToonyFactor:Ve,giEqualizationFactor:Gi,matcapFactor:Yi,matcapTexture:qi,rimLightingMixFactor:Qi,rimMultiplyTexture:$i,parametricRimColorFactor:Zi,parametricRimFresnelPowerFactor:Ji,parametricRimLiftFactor:Ki,outlineWidthMode:er,outlineWidthFactor:at,outlineWidthMultiplyTexture:tr,outlineColorFactor:nr,outlineLightingMixFactor:ir,uvAnimationMaskTexture:rr,uvAnimationScrollXSpeedFactor:or,uvAnimationScrollYSpeedFactor:Fe,uvAnimationRotationSpeedFactor:sr};return Hn(ee({},e),{pbrMetallicRoughness:{baseColorFactor:Di,baseColorTexture:Bi},normalTexture:Hi,emissiveTexture:zi,emissiveFactor:Wi,alphaMode:Ni,alphaCutoff:Vi,doubleSided:Fi,extensions:{VRMC_materials_mtoon:ar}})}_parseV0UnlitProperties(t,e){var n,i,r,o,s;const l=t.shader==="VRM/UnlitTransparentZWrite",a=t.shader==="VRM/UnlitTransparent"||l,u=this._v0ParseRenderQueue(t),d=t.shader==="VRM/UnlitCutout",h=a?"BLEND":d?"MASK":"OPAQUE",c=d?(i=(n=t.floatProperties)==null?void 0:n._Cutoff)!=null?i:.5:void 0,p=this._portTextureTransform(t),f=((o=(r=t.vectorProperties)==null?void 0:r._Color)!=null?o:[1,1,1,1]).map(_e),m=(s=t.textureProperties)==null?void 0:s._MainTex,g=m!=null?{index:m,extensions:ee({},p)}:void 0,v={specVersion:"1.0",transparentWithZWrite:l,renderQueueOffsetNumber:u,shadeColorFactor:f,shadeMultiplyTexture:g};return Hn(ee({},e),{pbrMetallicRoughness:{baseColorFactor:f,baseColorTexture:g},alphaMode:h,alphaCutoff:c,extensions:{VRMC_materials_mtoon:v}})}_portTextureTransform(t){var e,n,i,r,o;const s=(e=t.vectorProperties)==null?void 0:e._MainTex;if(s==null)return{};const l=[(n=s?.[0])!=null?n:0,(i=s?.[1])!=null?i:0],a=[(r=s?.[2])!=null?r:1,(o=s?.[3])!=null?o:1];return l[1]=1-a[1]-l[1],{KHR_texture_transform:{offset:l,scale:a}}}_v0ParseRenderQueue(t){var e,n;const i=t.shader==="VRM/UnlitTransparentZWrite",r=((e=t.keywordMap)==null?void 0:e._ALPHABLEND_ON)!=null||t.shader==="VRM/UnlitTransparent"||i,o=((n=t.floatProperties)==null?void 0:n._ZWrite)===1||i;let s=0;if(r){const l=t.renderQueue;l!=null&&(o?s=this._renderQueueMapTransparentZWrite.get(l):s=this._renderQueueMapTransparent.get(l))}return s}_populateRenderQueueMap(t){const e=new Set,n=new Set;t.forEach(i=>{var r,o;const s=i.shader==="VRM/UnlitTransparentZWrite",l=((r=i.keywordMap)==null?void 0:r._ALPHABLEND_ON)!=null||i.shader==="VRM/UnlitTransparent"||s,a=((o=i.floatProperties)==null?void 0:o._ZWrite)===1||s;if(l){const u=i.renderQueue;u!=null&&(a?n.add(u):e.add(u))}}),e.size>10&&console.warn(`VRMMaterialsV0CompatPlugin: This VRM uses ${e.size} render queues for Transparent materials while VRM 1.0 only supports up to 10 render queues. The model might not be rendered correctly.`),n.size>10&&console.warn(`VRMMaterialsV0CompatPlugin: This VRM uses ${n.size} render queues for TransparentZWrite materials while VRM 1.0 only supports up to 10 render queues. The model might not be rendered correctly.`),Array.from(e).sort().forEach((i,r)=>{const o=Math.min(Math.max(r-e.size+1,-9),0);this._renderQueueMapTransparent.set(i,o)}),Array.from(n).sort().forEach((i,r)=>{const o=Math.min(Math.max(r,0),9);this._renderQueueMapTransparentZWrite.set(i,o)})}},Wn=(t,e,n)=>new Promise((i,r)=>{var o=a=>{try{l(n.next(a))}catch(u){r(u)}},s=a=>{try{l(n.throw(a))}catch(u){r(u)}},l=a=>a.done?i(a.value):Promise.resolve(a.value).then(o,s);l((n=n.apply(t,e)).next())}),le=new _,pt=class extends Te{constructor(t){super(),this._attrPosition=new z(new Float32Array([0,0,0,0,0,0]),3),this._attrPosition.setUsage(Sr);const e=new se;e.setAttribute("position",this._attrPosition);const n=new rt({color:16711935,depthTest:!1,depthWrite:!1});this._line=new Ar(e,n),this.add(this._line),this.constraint=t}updateMatrixWorld(t){le.setFromMatrixPosition(this.constraint.destination.matrixWorld),this._attrPosition.setXYZ(0,le.x,le.y,le.z),this.constraint.source&&le.setFromMatrixPosition(this.constraint.source.matrixWorld),this._attrPosition.setXYZ(1,le.x,le.y,le.z),this._attrPosition.needsUpdate=!0,super.updateMatrixWorld(t)}};function zn(t,e){return e.set(t.elements[12],t.elements[13],t.elements[14])}var Xo=new _,Go=new _;function Yo(t,e){return t.decompose(Xo,e,Go),e}function et(t){return t.invert?t.invert():t.inverse(),t}var Vt=class{constructor(t,e){this.destination=t,this.source=e,this.weight=1}},qo=new _,Qo=new _,$o=new _,Zo=new A,Jo=new A,Ko=new A,es=class extends Vt{get aimAxis(){return this._aimAxis}set aimAxis(t){this._aimAxis=t,this._v3AimAxis.set(t==="PositiveX"?1:t==="NegativeX"?-1:0,t==="PositiveY"?1:t==="NegativeY"?-1:0,t==="PositiveZ"?1:t==="NegativeZ"?-1:0)}get dependencies(){const t=new Set([this.source]);return this.destination.parent&&t.add(this.destination.parent),t}constructor(t,e){super(t,e),this._aimAxis="PositiveX",this._v3AimAxis=new _(1,0,0),this._dstRestQuat=new A}setInitState(){this._dstRestQuat.copy(this.destination.quaternion)}update(){this.destination.updateWorldMatrix(!0,!1),this.source.updateWorldMatrix(!0,!1);const t=Zo.identity(),e=Jo.identity();this.destination.parent&&(Yo(this.destination.parent.matrixWorld,t),et(e.copy(t)));const n=qo.copy(this._v3AimAxis).applyQuaternion(this._dstRestQuat).applyQuaternion(t),i=zn(this.source.matrixWorld,Qo).sub(zn(this.destination.matrixWorld,$o)).normalize(),r=Ko.setFromUnitVectors(n,i).premultiply(e).multiply(t).multiply(this._dstRestQuat);this.destination.quaternion.copy(this._dstRestQuat).slerp(r,this.weight)}};function ts(t,e){const n=[t];let i=t.parent;for(;i!==null;)n.unshift(i),i=i.parent;n.forEach(r=>{e(r)})}var ns=class{constructor(){this._constraints=new Set,this._objectConstraintsMap=new Map}get constraints(){return this._constraints}addConstraint(t){this._constraints.add(t);let e=this._objectConstraintsMap.get(t.destination);e==null&&(e=new Set,this._objectConstraintsMap.set(t.destination,e)),e.add(t)}deleteConstraint(t){this._constraints.delete(t),this._objectConstraintsMap.get(t.destination).delete(t)}setInitState(){const t=new Set,e=new Set;for(const n of this._constraints)this._processConstraint(n,t,e,i=>i.setInitState())}update(){const t=new Set,e=new Set;for(const n of this._constraints)this._processConstraint(n,t,e,i=>i.update())}_processConstraint(t,e,n,i){if(n.has(t))return;if(e.has(t))throw new Error("VRMNodeConstraintManager: Circular dependency detected while updating constraints");e.add(t);const r=t.dependencies;for(const o of r)ts(o,s=>{const l=this._objectConstraintsMap.get(s);if(l)for(const a of l)this._processConstraint(a,e,n,i)});i(t),n.add(t)}},is=new A,rs=new A,os=class extends Vt{get dependencies(){return new Set([this.source])}constructor(t,e){super(t,e),this._dstRestQuat=new A,this._invSrcRestQuat=new A}setInitState(){this._dstRestQuat.copy(this.destination.quaternion),et(this._invSrcRestQuat.copy(this.source.quaternion))}update(){const t=is.copy(this._invSrcRestQuat).multiply(this.source.quaternion),e=rs.copy(this._dstRestQuat).multiply(t);this.destination.quaternion.copy(this._dstRestQuat).slerp(e,this.weight)}},ss=new _,as=new A,ls=new A,us=class extends Vt{get rollAxis(){return this._rollAxis}set rollAxis(t){this._rollAxis=t,this._v3RollAxis.set(t==="X"?1:0,t==="Y"?1:0,t==="Z"?1:0)}get dependencies(){return new Set([this.source])}constructor(t,e){super(t,e),this._rollAxis="X",this._v3RollAxis=new _(1,0,0),this._dstRestQuat=new A,this._invDstRestQuat=new A,this._invSrcRestQuatMulDstRestQuat=new A}setInitState(){this._dstRestQuat.copy(this.destination.quaternion),et(this._invDstRestQuat.copy(this._dstRestQuat)),et(this._invSrcRestQuatMulDstRestQuat.copy(this.source.quaternion)).multiply(this._dstRestQuat)}update(){const t=as.copy(this._invDstRestQuat).multiply(this.source.quaternion).multiply(this._invSrcRestQuatMulDstRestQuat),e=ss.copy(this._v3RollAxis).applyQuaternion(t),i=ls.setFromUnitVectors(e,this._v3RollAxis).premultiply(this._dstRestQuat).multiply(t);this.destination.quaternion.copy(this._dstRestQuat).slerp(i,this.weight)}},ds=new Set(["1.0","1.0-beta"]),Si=class Oe{get name(){return Oe.EXTENSION_NAME}constructor(e,n){this.parser=e,this.helperRoot=n?.helperRoot}afterRoot(e){return Wn(this,null,function*(){e.userData.vrmNodeConstraintManager=yield this._import(e)})}_import(e){return Wn(this,null,function*(){var n;const i=this.parser.json;if(!(((n=i.extensionsUsed)==null?void 0:n.indexOf(Oe.EXTENSION_NAME))!==-1))return null;const o=new ns,s=yield this.parser.getDependencies("node");return s.forEach((l,a)=>{var u;const d=i.nodes[a],h=(u=d?.extensions)==null?void 0:u[Oe.EXTENSION_NAME];if(h==null)return;const c=h.specVersion;if(!ds.has(c)){console.warn(`VRMNodeConstraintLoaderPlugin: Unknown ${Oe.EXTENSION_NAME} specVersion "${c}"`);return}const p=h.constraint;if(p.roll!=null){const f=this._importRollConstraint(l,s,p.roll);o.addConstraint(f)}else if(p.aim!=null){const f=this._importAimConstraint(l,s,p.aim);o.addConstraint(f)}else if(p.rotation!=null){const f=this._importRotationConstraint(l,s,p.rotation);o.addConstraint(f)}}),e.scene.updateMatrixWorld(),o.setInitState(),o})}_importRollConstraint(e,n,i){const{source:r,rollAxis:o,weight:s}=i,l=n[r],a=new us(e,l);if(o!=null&&(a.rollAxis=o),s!=null&&(a.weight=s),this.helperRoot){const u=new pt(a);this.helperRoot.add(u)}return a}_importAimConstraint(e,n,i){const{source:r,aimAxis:o,weight:s}=i,l=n[r],a=new es(e,l);if(o!=null&&(a.aimAxis=o),s!=null&&(a.weight=s),this.helperRoot){const u=new pt(a);this.helperRoot.add(u)}return a}_importRotationConstraint(e,n,i){const{source:r,weight:o}=i,s=n[r],l=new os(e,s);if(o!=null&&(l.weight=o),this.helperRoot){const a=new pt(l);this.helperRoot.add(a)}return l}};Si.EXTENSION_NAME="VRMC_node_constraint";var hs=Si,We=(t,e,n)=>new Promise((i,r)=>{var o=a=>{try{l(n.next(a))}catch(u){r(u)}},s=a=>{try{l(n.throw(a))}catch(u){r(u)}},l=a=>a.done?i(a.value):Promise.resolve(a.value).then(o,s);l((n=n.apply(t,e)).next())}),Ft=class{},ft=new _,ce=new _,Ai=class extends Ft{get type(){return"capsule"}constructor(t){var e,n,i,r;super(),this.offset=(e=t?.offset)!=null?e:new _(0,0,0),this.tail=(n=t?.tail)!=null?n:new _(0,0,0),this.radius=(i=t?.radius)!=null?i:0,this.inside=(r=t?.inside)!=null?r:!1}calculateCollision(t,e,n,i){ft.setFromMatrixPosition(t),ce.subVectors(this.tail,this.offset).applyMatrix4(t),ce.sub(ft);const r=ce.lengthSq();i.copy(e).sub(ft);const o=ce.dot(i);o<=0||(r<=o||ce.multiplyScalar(o/r),i.sub(ce));const s=i.length(),l=this.inside?this.radius-n-s:s-n-this.radius;return l<0&&(i.multiplyScalar(1/s),this.inside&&i.negate()),l}},mt=new _,jn=new ne,Ei=class extends Ft{get type(){return"plane"}constructor(t){var e,n;super(),this.offset=(e=t?.offset)!=null?e:new _(0,0,0),this.normal=(n=t?.normal)!=null?n:new _(0,0,1)}calculateCollision(t,e,n,i){i.setFromMatrixPosition(t),i.negate().add(e),jn.getNormalMatrix(t),mt.copy(this.normal).applyNormalMatrix(jn).normalize();const r=i.dot(mt)-n;return i.copy(mt),r}},cs=new _,Pi=class extends Ft{get type(){return"sphere"}constructor(t){var e,n,i;super(),this.offset=(e=t?.offset)!=null?e:new _(0,0,0),this.radius=(n=t?.radius)!=null?n:0,this.inside=(i=t?.inside)!=null?i:!1}calculateCollision(t,e,n,i){i.subVectors(e,cs.setFromMatrixPosition(t));const r=i.length(),o=this.inside?this.radius-n-r:r-n-this.radius;return o<0&&(i.multiplyScalar(1/r),this.inside&&i.negate()),o}},te=new _,ps=class extends se{constructor(t){super(),this.worldScale=1,this._currentRadius=0,this._currentOffset=new _,this._currentTail=new _,this._shape=t,this._attrPos=new z(new Float32Array(396),3),this.setAttribute("position",this._attrPos),this._attrIndex=new z(new Uint16Array(264),1),this.setIndex(this._attrIndex),this._buildIndex(),this.update()}update(){let t=!1;const e=this._shape.radius/this.worldScale;this._currentRadius!==e&&(this._currentRadius=e,t=!0),this._currentOffset.equals(this._shape.offset)||(this._currentOffset.copy(this._shape.offset),t=!0);const n=te.copy(this._shape.tail).divideScalar(this.worldScale);this._currentTail.distanceToSquared(n)>1e-10&&(this._currentTail.copy(n),t=!0),t&&this._buildPosition()}_buildPosition(){te.copy(this._currentTail).sub(this._currentOffset);const t=te.length()/this._currentRadius;for(let i=0;i<=16;i++){const r=i/16*Math.PI;this._attrPos.setXYZ(i,-Math.sin(r),-Math.cos(r),0),this._attrPos.setXYZ(17+i,t+Math.sin(r),Math.cos(r),0),this._attrPos.setXYZ(34+i,-Math.sin(r),0,-Math.cos(r)),this._attrPos.setXYZ(51+i,t+Math.sin(r),0,Math.cos(r))}for(let i=0;i<32;i++){const r=i/16*Math.PI;this._attrPos.setXYZ(68+i,0,Math.sin(r),Math.cos(r)),this._attrPos.setXYZ(100+i,t,Math.sin(r),Math.cos(r))}const e=Math.atan2(te.y,Math.sqrt(te.x*te.x+te.z*te.z)),n=-Math.atan2(te.z,te.x);this.rotateZ(e),this.rotateY(n),this.scale(this._currentRadius,this._currentRadius,this._currentRadius),this.translate(this._currentOffset.x,this._currentOffset.y,this._currentOffset.z),this._attrPos.needsUpdate=!0}_buildIndex(){for(let t=0;t<34;t++){const e=(t+1)%34;this._attrIndex.setXY(t*2,t,e),this._attrIndex.setXY(68+t*2,34+t,34+e)}for(let t=0;t<32;t++){const e=(t+1)%32;this._attrIndex.setXY(136+t*2,68+t,68+e),this._attrIndex.setXY(200+t*2,100+t,100+e)}this._attrIndex.needsUpdate=!0}},fs=class extends se{constructor(t){super(),this.worldScale=1,this._currentOffset=new _,this._currentNormal=new _,this._shape=t,this._attrPos=new z(new Float32Array(18),3),this.setAttribute("position",this._attrPos),this._attrIndex=new z(new Uint16Array(10),1),this.setIndex(this._attrIndex),this._buildIndex(),this.update()}update(){let t=!1;this._currentOffset.equals(this._shape.offset)||(this._currentOffset.copy(this._shape.offset),t=!0),this._currentNormal.equals(this._shape.normal)||(this._currentNormal.copy(this._shape.normal),t=!0),t&&this._buildPosition()}_buildPosition(){this._attrPos.setXYZ(0,-.5,-.5,0),this._attrPos.setXYZ(1,.5,-.5,0),this._attrPos.setXYZ(2,.5,.5,0),this._attrPos.setXYZ(3,-.5,.5,0),this._attrPos.setXYZ(4,0,0,0),this._attrPos.setXYZ(5,0,0,.25),this.translate(this._currentOffset.x,this._currentOffset.y,this._currentOffset.z),this.lookAt(this._currentNormal),this._attrPos.needsUpdate=!0}_buildIndex(){this._attrIndex.setXY(0,0,1),this._attrIndex.setXY(2,1,2),this._attrIndex.setXY(4,2,3),this._attrIndex.setXY(6,3,0),this._attrIndex.setXY(8,4,5),this._attrIndex.needsUpdate=!0}},ms=class extends se{constructor(t){super(),this.worldScale=1,this._currentRadius=0,this._currentOffset=new _,this._shape=t,this._attrPos=new z(new Float32Array(288),3),this.setAttribute("position",this._attrPos),this._attrIndex=new z(new Uint16Array(192),1),this.setIndex(this._attrIndex),this._buildIndex(),this.update()}update(){let t=!1;const e=this._shape.radius/this.worldScale;this._currentRadius!==e&&(this._currentRadius=e,t=!0),this._currentOffset.equals(this._shape.offset)||(this._currentOffset.copy(this._shape.offset),t=!0),t&&this._buildPosition()}_buildPosition(){for(let t=0;t<32;t++){const e=t/16*Math.PI;this._attrPos.setXYZ(t,Math.cos(e),Math.sin(e),0),this._attrPos.setXYZ(32+t,0,Math.cos(e),Math.sin(e)),this._attrPos.setXYZ(64+t,Math.sin(e),0,Math.cos(e))}this.scale(this._currentRadius,this._currentRadius,this._currentRadius),this.translate(this._currentOffset.x,this._currentOffset.y,this._currentOffset.z),this._attrPos.needsUpdate=!0}_buildIndex(){for(let t=0;t<32;t++){const e=(t+1)%32;this._attrIndex.setXY(t*2,t,e),this._attrIndex.setXY(64+t*2,32+t,32+e),this._attrIndex.setXY(128+t*2,64+t,64+e)}this._attrIndex.needsUpdate=!0}},gs=new _,gt=class extends Te{constructor(t){if(super(),this.matrixAutoUpdate=!1,this.collider=t,this.collider.shape instanceof Pi)this._geometry=new ms(this.collider.shape);else if(this.collider.shape instanceof Ai)this._geometry=new ps(this.collider.shape);else if(this.collider.shape instanceof Ei)this._geometry=new fs(this.collider.shape);else throw new Error("VRMSpringBoneColliderHelper: Unknown collider shape type detected");const e=new rt({color:16711935,depthTest:!1,depthWrite:!1});this._line=new Ct(this._geometry,e),this.add(this._line)}dispose(){this._geometry.dispose()}updateMatrixWorld(t){this.collider.updateWorldMatrix(!0,!1),this.matrix.copy(this.collider.matrixWorld);const e=this.matrix.elements;this._geometry.worldScale=gs.set(e[0],e[1],e[2]).length(),this._geometry.update(),super.updateMatrixWorld(t)}},_s=class extends se{constructor(t){super(),this.worldScale=1,this._currentRadius=0,this._currentTail=new _,this._springBone=t,this._attrPos=new z(new Float32Array(294),3),this.setAttribute("position",this._attrPos),this._attrIndex=new z(new Uint16Array(194),1),this.setIndex(this._attrIndex),this._buildIndex(),this.update()}update(){let t=!1;const e=this._springBone.settings.hitRadius/this.worldScale;this._currentRadius!==e&&(this._currentRadius=e,t=!0),this._currentTail.equals(this._springBone.initialLocalChildPosition)||(this._currentTail.copy(this._springBone.initialLocalChildPosition),t=!0),t&&this._buildPosition()}_buildPosition(){for(let t=0;t<32;t++){const e=t/16*Math.PI;this._attrPos.setXYZ(t,Math.cos(e),Math.sin(e),0),this._attrPos.setXYZ(32+t,0,Math.cos(e),Math.sin(e)),this._attrPos.setXYZ(64+t,Math.sin(e),0,Math.cos(e))}this.scale(this._currentRadius,this._currentRadius,this._currentRadius),this.translate(this._currentTail.x,this._currentTail.y,this._currentTail.z),this._attrPos.setXYZ(96,0,0,0),this._attrPos.setXYZ(97,this._currentTail.x,this._currentTail.y,this._currentTail.z),this._attrPos.needsUpdate=!0}_buildIndex(){for(let t=0;t<32;t++){const e=(t+1)%32;this._attrIndex.setXY(t*2,t,e),this._attrIndex.setXY(64+t*2,32+t,32+e),this._attrIndex.setXY(128+t*2,64+t,64+e)}this._attrIndex.setXY(192,96,97),this._attrIndex.needsUpdate=!0}},vs=new _,Ms=class extends Te{constructor(t){super(),this.matrixAutoUpdate=!1,this.springBone=t,this._geometry=new _s(this.springBone);const e=new rt({color:16776960,depthTest:!1,depthWrite:!1});this._line=new Ct(this._geometry,e),this.add(this._line)}dispose(){this._geometry.dispose()}updateMatrixWorld(t){this.springBone.bone.updateWorldMatrix(!0,!1),this.matrix.copy(this.springBone.bone.matrixWorld);const e=this.matrix.elements;this._geometry.worldScale=vs.set(e[0],e[1],e[2]).length(),this._geometry.update(),super.updateMatrixWorld(t)}},_t=class extends we{constructor(t){super(),this.colliderMatrix=new ie,this.shape=t}updateWorldMatrix(t,e){super.updateWorldMatrix(t,e),xs(this.colliderMatrix,this.matrixWorld,this.shape.offset)}};function xs(t,e,n){const i=e.elements;t.copy(e),n&&(t.elements[12]=i[0]*n.x+i[4]*n.y+i[8]*n.z+i[12],t.elements[13]=i[1]*n.x+i[5]*n.y+i[9]*n.z+i[13],t.elements[14]=i[2]*n.x+i[6]*n.y+i[10]*n.z+i[14])}var ys=new ie;function ws(t){return t.invert?t.invert():t.getInverse(ys.copy(t)),t}var Ts=class{constructor(t){this._inverseCache=new ie,this._shouldUpdateInverse=!0,this.matrix=t;const e={set:(n,i,r)=>(this._shouldUpdateInverse=!0,n[i]=r,!0)};this._originalElements=t.elements,t.elements=new Proxy(t.elements,e)}get inverse(){return this._shouldUpdateInverse&&(ws(this._inverseCache.copy(this.matrix)),this._shouldUpdateInverse=!1),this._inverseCache}revert(){this.matrix.elements=this._originalElements}},vt=new ie,ve=new _,Ee=new _,Pe=new _,Le=new _,Rs=new ie,Ss=class{constructor(t,e,n={},i=[]){this._currentTail=new _,this._prevTail=new _,this._boneAxis=new _,this._worldSpaceBoneLength=0,this._center=null,this._initialLocalMatrix=new ie,this._initialLocalRotation=new A,this._initialLocalChildPosition=new _;var r,o,s,l,a,u;this.bone=t,this.bone.matrixAutoUpdate=!1,this.child=e,this.settings={hitRadius:(r=n.hitRadius)!=null?r:0,stiffness:(o=n.stiffness)!=null?o:1,gravityPower:(s=n.gravityPower)!=null?s:0,gravityDir:(a=(l=n.gravityDir)==null?void 0:l.clone())!=null?a:new _(0,-1,0),dragForce:(u=n.dragForce)!=null?u:.4},this.colliderGroups=i}get dependencies(){const t=new Set,e=this.bone.parent;e&&t.add(e);for(let n=0;n<this.colliderGroups.length;n++)for(let i=0;i<this.colliderGroups[n].colliders.length;i++)t.add(this.colliderGroups[n].colliders[i]);return t}get center(){return this._center}set center(t){var e;(e=this._center)!=null&&e.userData.inverseCacheProxy&&(this._center.userData.inverseCacheProxy.revert(),delete this._center.userData.inverseCacheProxy),this._center=t,this._center&&(this._center.userData.inverseCacheProxy||(this._center.userData.inverseCacheProxy=new Ts(this._center.matrixWorld)))}get initialLocalChildPosition(){return this._initialLocalChildPosition}get _parentMatrixWorld(){return this.bone.parent?this.bone.parent.matrixWorld:vt}setInitState(){this._initialLocalMatrix.copy(this.bone.matrix),this._initialLocalRotation.copy(this.bone.quaternion),this.child?this._initialLocalChildPosition.copy(this.child.position):this._initialLocalChildPosition.copy(this.bone.position).normalize().multiplyScalar(.07);const t=this._getMatrixWorldToCenter();this.bone.localToWorld(this._currentTail.copy(this._initialLocalChildPosition)).applyMatrix4(t),this._prevTail.copy(this._currentTail),this._boneAxis.copy(this._initialLocalChildPosition).normalize()}reset(){this.bone.quaternion.copy(this._initialLocalRotation),this.bone.updateMatrix(),this.bone.matrixWorld.multiplyMatrices(this._parentMatrixWorld,this.bone.matrix);const t=this._getMatrixWorldToCenter();this.bone.localToWorld(this._currentTail.copy(this._initialLocalChildPosition)).applyMatrix4(t),this._prevTail.copy(this._currentTail)}update(t){if(t<=0)return;this._calcWorldSpaceBoneLength();const e=Ee.copy(this._boneAxis).transformDirection(this._initialLocalMatrix).transformDirection(this._parentMatrixWorld);Le.copy(this._currentTail).add(ve.subVectors(this._currentTail,this._prevTail).multiplyScalar(1-this.settings.dragForce)).applyMatrix4(this._getMatrixCenterToWorld()).addScaledVector(e,this.settings.stiffness*t).addScaledVector(this.settings.gravityDir,this.settings.gravityPower*t),Pe.setFromMatrixPosition(this.bone.matrixWorld),Le.sub(Pe).normalize().multiplyScalar(this._worldSpaceBoneLength).add(Pe),this._collision(Le),this._prevTail.copy(this._currentTail),this._currentTail.copy(Le).applyMatrix4(this._getMatrixWorldToCenter());const n=Rs.multiplyMatrices(this._parentMatrixWorld,this._initialLocalMatrix).invert();this.bone.quaternion.setFromUnitVectors(this._boneAxis,ve.copy(Le).applyMatrix4(n).normalize()).premultiply(this._initialLocalRotation),this.bone.updateMatrix(),this.bone.matrixWorld.multiplyMatrices(this._parentMatrixWorld,this.bone.matrix)}_collision(t){for(let e=0;e<this.colliderGroups.length;e++)for(let n=0;n<this.colliderGroups[e].colliders.length;n++){const i=this.colliderGroups[e].colliders[n],r=i.shape.calculateCollision(i.colliderMatrix,t,this.settings.hitRadius,ve);if(r<0){t.addScaledVector(ve,-r),t.sub(Pe);const o=t.length();t.multiplyScalar(this._worldSpaceBoneLength/o).add(Pe)}}}_calcWorldSpaceBoneLength(){ve.setFromMatrixPosition(this.bone.matrixWorld),this.child?Ee.setFromMatrixPosition(this.child.matrixWorld):(Ee.copy(this._initialLocalChildPosition),Ee.applyMatrix4(this.bone.matrixWorld)),this._worldSpaceBoneLength=ve.sub(Ee).length()}_getMatrixCenterToWorld(){return this._center?this._center.matrixWorld:vt}_getMatrixWorldToCenter(){return this._center?this._center.userData.inverseCacheProxy.inverse:vt}};function As(t,e){const n=[];let i=t;for(;i!==null;)n.unshift(i),i=i.parent;n.forEach(r=>{e(r)})}function It(t,e){t.children.forEach(n=>{e(n)||It(n,e)})}function Es(t){var e;const n=new Map;for(const i of t){let r=i;do{const o=((e=n.get(r))!=null?e:0)+1;if(o===t.size)return r;n.set(r,o),r=r.parent}while(r!==null)}return null}var Xn=class{constructor(){this._joints=new Set,this._sortedJoints=[],this._hasWarnedCircularDependency=!1,this._ancestors=[],this._objectSpringBonesMap=new Map,this._isSortedJointsDirty=!1,this._relevantChildrenUpdated=this._relevantChildrenUpdated.bind(this)}get joints(){return this._joints}get springBones(){return console.warn("VRMSpringBoneManager: springBones is deprecated. use joints instead."),this._joints}get colliderGroups(){const t=new Set;return this._joints.forEach(e=>{e.colliderGroups.forEach(n=>{t.add(n)})}),Array.from(t)}get colliders(){const t=new Set;return this.colliderGroups.forEach(e=>{e.colliders.forEach(n=>{t.add(n)})}),Array.from(t)}addJoint(t){this._joints.add(t);let e=this._objectSpringBonesMap.get(t.bone);e==null&&(e=new Set,this._objectSpringBonesMap.set(t.bone,e)),e.add(t),this._isSortedJointsDirty=!0}addSpringBone(t){console.warn("VRMSpringBoneManager: addSpringBone() is deprecated. use addJoint() instead."),this.addJoint(t)}deleteJoint(t){this._joints.delete(t),this._objectSpringBonesMap.get(t.bone).delete(t),this._isSortedJointsDirty=!0}deleteSpringBone(t){console.warn("VRMSpringBoneManager: deleteSpringBone() is deprecated. use deleteJoint() instead."),this.deleteJoint(t)}setInitState(){this._sortJoints();for(let t=0;t<this._sortedJoints.length;t++){const e=this._sortedJoints[t];e.bone.updateMatrix(),e.bone.updateWorldMatrix(!1,!1),e.setInitState()}}reset(){this._sortJoints();for(let t=0;t<this._sortedJoints.length;t++){const e=this._sortedJoints[t];e.bone.updateMatrix(),e.bone.updateWorldMatrix(!1,!1),e.reset()}}update(t){this._sortJoints();for(let e=0;e<this._ancestors.length;e++)this._ancestors[e].updateWorldMatrix(e===0,!1);for(let e=0;e<this._sortedJoints.length;e++){const n=this._sortedJoints[e];n.bone.updateMatrix(),n.bone.updateWorldMatrix(!1,!1),n.update(t),It(n.bone,this._relevantChildrenUpdated)}}_sortJoints(){if(!this._isSortedJointsDirty)return;const t=[],e=new Set,n=new Set,i=new Set;for(const o of this._joints)this._insertJointSort(o,e,n,t,i);this._sortedJoints=t;const r=Es(i);this._ancestors=[],r&&(this._ancestors.push(r),It(r,o=>{var s,l;return((l=(s=this._objectSpringBonesMap.get(o))==null?void 0:s.size)!=null?l:0)>0?!0:(this._ancestors.push(o),!1)})),this._isSortedJointsDirty=!1}_insertJointSort(t,e,n,i,r){if(n.has(t))return;if(e.has(t)){this._hasWarnedCircularDependency||(console.warn("VRMSpringBoneManager: Circular dependency detected"),this._hasWarnedCircularDependency=!0);return}e.add(t);const o=t.dependencies;for(const s of o){let l=!1,a=null;As(s,u=>{const d=this._objectSpringBonesMap.get(u);if(d)for(const h of d)l=!0,this._insertJointSort(h,e,n,i,r);else l||(a=u)}),a&&r.add(a)}i.push(t),n.add(t)}_relevantChildrenUpdated(t){var e,n;return((n=(e=this._objectSpringBonesMap.get(t))==null?void 0:e.size)!=null?n:0)>0?!0:(t.updateWorldMatrix(!1,!1),!1)}},Gn="VRMC_springBone_extended_collider",Ps=new Set(["1.0","1.0-beta"]),Ls=new Set(["1.0"]),Li=class ye{get name(){return ye.EXTENSION_NAME}constructor(e,n){var i;this.parser=e,this.jointHelperRoot=n?.jointHelperRoot,this.colliderHelperRoot=n?.colliderHelperRoot,this.useExtendedColliders=(i=n?.useExtendedColliders)!=null?i:!0}afterRoot(e){return We(this,null,function*(){e.userData.vrmSpringBoneManager=yield this._import(e)})}_import(e){return We(this,null,function*(){const n=yield this._v1Import(e);if(n!=null)return n;const i=yield this._v0Import(e);return i??null})}_v1Import(e){return We(this,null,function*(){var n,i,r,o,s;const l=e.parser.json;if(!(((n=l.extensionsUsed)==null?void 0:n.indexOf(ye.EXTENSION_NAME))!==-1))return null;const u=new Xn,d=yield e.parser.getDependencies("node"),h=(i=l.extensions)==null?void 0:i[ye.EXTENSION_NAME];if(!h)return null;const c=h.specVersion;if(!Ps.has(c))return console.warn(`VRMSpringBoneLoaderPlugin: Unknown ${ye.EXTENSION_NAME} specVersion "${c}"`),null;const p=(r=h.colliders)==null?void 0:r.map((m,g)=>{var v,M,R,S,y,w,P,T,L,x,E,b,I,N,B;const V=d[m.node];if(V==null)return console.warn(`VRMSpringBoneLoaderPlugin: The collider #${g} attempted to reference a node #${m.node} but not found. Skipping the collider`),null;const O=m.shape,k=(v=m.extensions)==null?void 0:v[Gn];if(this.useExtendedColliders&&k!=null){const W=k.specVersion;if(!Ls.has(W))console.warn(`VRMSpringBoneLoaderPlugin: Unknown ${Gn} specVersion "${W}". Fallbacking to the ${ye.EXTENSION_NAME} definition`);else{const D=k.shape;if(D.sphere)return this._importSphereCollider(V,{offset:new _().fromArray((M=D.sphere.offset)!=null?M:[0,0,0]),radius:(R=D.sphere.radius)!=null?R:0,inside:(S=D.sphere.inside)!=null?S:!1});if(D.capsule)return this._importCapsuleCollider(V,{offset:new _().fromArray((y=D.capsule.offset)!=null?y:[0,0,0]),radius:(w=D.capsule.radius)!=null?w:0,tail:new _().fromArray((P=D.capsule.tail)!=null?P:[0,0,0]),inside:(T=D.capsule.inside)!=null?T:!1});if(D.plane)return this._importPlaneCollider(V,{offset:new _().fromArray((L=D.plane.offset)!=null?L:[0,0,0]),normal:new _().fromArray((x=D.plane.normal)!=null?x:[0,0,1])})}}if(O.sphere)return this._importSphereCollider(V,{offset:new _().fromArray((E=O.sphere.offset)!=null?E:[0,0,0]),radius:(b=O.sphere.radius)!=null?b:0,inside:!1});if(O.capsule)return this._importCapsuleCollider(V,{offset:new _().fromArray((I=O.capsule.offset)!=null?I:[0,0,0]),radius:(N=O.capsule.radius)!=null?N:0,tail:new _().fromArray((B=O.capsule.tail)!=null?B:[0,0,0]),inside:!1});console.warn(`VRMSpringBoneLoaderPlugin: The collider #${g} has no valid shape. Skipping the collider`)}),f=(o=h.colliderGroups)==null?void 0:o.map((m,g)=>{var v;return{colliders:((v=m.colliders)!=null?v:[]).map(R=>{const S=p?.[R];return S??(console.warn(`VRMSpringBoneLoaderPlugin: The collider group #${g} attempted to reference a collider #${R} but not found. Skipping the collider`),null)}).filter(R=>R!=null),name:m.name}});return(s=h.springs)==null||s.forEach((m,g)=>{var v;const M=m.joints,R=(v=m.colliderGroups)==null?void 0:v.map(w=>{const P=f?.[w];return P??(console.warn(`VRMSpringBoneLoaderPlugin: The spring #${g} attempted to reference a collider group #${w} but not found. Skipping the collider group`),null)}).filter(w=>w!=null),S=m.center!=null?d[m.center]:void 0;let y;M.forEach(w=>{if(y){const P=y.node,T=d[P],L=w.node,x=d[L],E={hitRadius:y.hitRadius,dragForce:y.dragForce,gravityPower:y.gravityPower,stiffness:y.stiffness,gravityDir:y.gravityDir!=null?new _().fromArray(y.gravityDir):void 0},b=this._importJoint(T,x,E,R);S&&(b.center=S),u.addJoint(b)}y=w})}),u.setInitState(),u})}_v0Import(e){return We(this,null,function*(){var n,i,r;const o=e.parser.json;if(!(((n=o.extensionsUsed)==null?void 0:n.indexOf("VRM"))!==-1))return null;const l=(i=o.extensions)==null?void 0:i.VRM,a=l?.secondaryAnimation;if(!a)return null;const u=a?.boneGroups;if(!u)return null;const d=new Xn,h=yield e.parser.getDependencies("node"),c=(r=a.colliderGroups)==null?void 0:r.map((p,f)=>{var m;const g=h[p.node];return g==null?(console.warn(`VRMSpringBoneLoaderPlugin: The collider group #${f} attempted to reference a node #${p.node} but not found. Skipping the collider group`),null):{colliders:((m=p.colliders)!=null?m:[]).map((M,R)=>{var S,y,w;const P=new _(0,0,0);return M.offset&&P.set((S=M.offset.x)!=null?S:0,(y=M.offset.y)!=null?y:0,M.offset.z?-M.offset.z:0),this._importSphereCollider(g,{offset:P,radius:(w=M.radius)!=null?w:0,inside:!1})})}});return u?.forEach((p,f)=>{const m=p.bones;m&&m.forEach(g=>{var v,M,R,S;const y=h[g];if(y==null){console.warn(`VRMSpringBoneLoaderPlugin: The spring bone group #${f} attempted to reference a node #${g} but not found. Skipping the node`);return}const w=new _;p.gravityDir?w.set((v=p.gravityDir.x)!=null?v:0,(M=p.gravityDir.y)!=null?M:0,(R=p.gravityDir.z)!=null?R:0):w.set(0,-1,0);const P=p.center!=null?h[p.center]:void 0,T={hitRadius:p.hitRadius,dragForce:p.dragForce,gravityPower:p.gravityPower,stiffness:p.stiffiness,gravityDir:w},L=(S=p.colliderGroups)==null?void 0:S.map(x=>{const E=c?.[x];return E??(console.warn(`VRMSpringBoneLoaderPlugin: The spring #${f} attempted to reference a collider group #${x} but not found. Skipping the collider group`),null)}).filter(x=>x!=null);y.traverse(x=>{var E;const b=(E=x.children[0])!=null?E:null,I=this._importJoint(x,b,T,L);P&&(I.center=P),d.addJoint(I)})})}),e.scene.updateMatrixWorld(),d.setInitState(),d})}_importJoint(e,n,i,r){const o=new Ss(e,n,i,r);if(this.jointHelperRoot){const s=new Ms(o);this.jointHelperRoot.add(s),s.renderOrder=this.jointHelperRoot.renderOrder}return o}_importSphereCollider(e,n){const i=new Pi(n),r=new _t(i);if(e.add(r),this.colliderHelperRoot){const o=new gt(r);this.colliderHelperRoot.add(o),o.renderOrder=this.colliderHelperRoot.renderOrder}return r}_importCapsuleCollider(e,n){const i=new Ai(n),r=new _t(i);if(e.add(r),this.colliderHelperRoot){const o=new gt(r);this.colliderHelperRoot.add(o),o.renderOrder=this.colliderHelperRoot.renderOrder}return r}_importPlaneCollider(e,n){const i=new Ei(n),r=new _t(i);if(e.add(r),this.colliderHelperRoot){const o=new gt(r);this.colliderHelperRoot.add(o),o.renderOrder=this.colliderHelperRoot.renderOrder}return r}};Li.EXTENSION_NAME="VRMC_springBone";var bs=Li,Is=class{get name(){return"VRMLoaderPlugin"}constructor(t,e){var n,i,r,o,s,l,a,u,d,h;this.parser=t;const c=e?.helperRoot,p=e?.autoUpdateHumanBones;this.expressionPlugin=(n=e?.expressionPlugin)!=null?n:new Gr(t),this.firstPersonPlugin=(i=e?.firstPersonPlugin)!=null?i:new qr(t),this.humanoidPlugin=(r=e?.humanoidPlugin)!=null?r:new to(t,{helperRoot:c,autoUpdateHumanBones:p}),this.lookAtPlugin=(o=e?.lookAtPlugin)!=null?o:new _o(t,{helperRoot:c}),this.metaPlugin=(s=e?.metaPlugin)!=null?s:new xo(t),this.mtoonMaterialPlugin=(l=e?.mtoonMaterialPlugin)!=null?l:new No(t),this.materialsHDREmissiveMultiplierPlugin=(a=e?.materialsHDREmissiveMultiplierPlugin)!=null?a:new Fo(t),this.materialsV0CompatPlugin=(u=e?.materialsV0CompatPlugin)!=null?u:new jo(t),this.springBonePlugin=(d=e?.springBonePlugin)!=null?d:new bs(t,{colliderHelperRoot:c,jointHelperRoot:c}),this.nodeConstraintPlugin=(h=e?.nodeConstraintPlugin)!=null?h:new hs(t,{helperRoot:c})}beforeRoot(){return Be(this,null,function*(){yield this.materialsV0CompatPlugin.beforeRoot(),yield this.mtoonMaterialPlugin.beforeRoot()})}loadMesh(t){return Be(this,null,function*(){return yield this.mtoonMaterialPlugin.loadMesh(t)})}getMaterialType(t){const e=this.mtoonMaterialPlugin.getMaterialType(t);return e??null}extendMaterialParams(t,e){return Be(this,null,function*(){yield this.materialsHDREmissiveMultiplierPlugin.extendMaterialParams(t,e),yield this.mtoonMaterialPlugin.extendMaterialParams(t,e)})}afterRoot(t){return Be(this,null,function*(){yield this.metaPlugin.afterRoot(t),yield this.humanoidPlugin.afterRoot(t),yield this.expressionPlugin.afterRoot(t),yield this.lookAtPlugin.afterRoot(t),yield this.firstPersonPlugin.afterRoot(t),yield this.springBonePlugin.afterRoot(t),yield this.nodeConstraintPlugin.afterRoot(t),yield this.mtoonMaterialPlugin.afterRoot(t);const e=t.userData.vrmMeta,n=t.userData.vrmHumanoid;if(e&&n){const i=new wo({scene:t.scene,expressionManager:t.userData.vrmExpressionManager,firstPerson:t.userData.vrmFirstPerson,humanoid:n,lookAt:t.userData.vrmLookAt,meta:e,materials:t.userData.vrmMToonMaterials,springBoneManager:t.userData.vrmSpringBoneManager,nodeConstraintManager:t.userData.vrmNodeConstraintManager});t.userData.vrm=i}})}};function Cs(t){const e=new Set;return t.traverse(n=>{if(!n.isMesh)return;const i=n;e.add(i)}),e}function Yn(t,e,n){if(e.size===1){const s=e.values().next().value;if(s.weight===1)return t[s.index]}const i=new Float32Array(t[0].count*3);let r=0;if(n)r=1;else for(const s of e)r+=s.weight;for(const s of e){const l=t[s.index],a=s.weight/r;for(let u=0;u<l.count;u++)i[u*3+0]+=l.getX(u)*a,i[u*3+1]+=l.getY(u)*a,i[u*3+2]+=l.getZ(u)*a}return new z(i,3)}function Os(t){var e;const n=Cs(t.scene),i=new Map,r=(e=t.expressionManager)==null?void 0:e.expressionMap;if(r!=null)for(const[o,s]of Object.entries(r)){const l=new Set;for(const a of s.binds)if(a instanceof Ke){if(a.weight!==0)for(const u of a.primitives){let d=i.get(u);d==null&&(d=new Map,i.set(u,d));let h=d.get(o);h==null&&(h=new Set,d.set(o,h)),h.add(a)}l.add(a)}for(const a of l)s.deleteBind(a)}for(const o of n){const s=i.get(o);if(s==null)continue;const l=o.geometry.morphAttributes;o.geometry.morphAttributes={};const a=o.geometry.clone();o.geometry=a;const u=a.morphTargetsRelative,d=l.position!=null,h=l.normal!=null,c={},p={},f=[];if(d||h){d&&(c.position=[]),h&&(c.normal=[]);let m=0;for(const[g,v]of s)d&&(c.position[m]=Yn(l.position,v,u)),h&&(c.normal[m]=Yn(l.normal,v,u)),r?.[g].addBind(new Ke({index:m,weight:1,primitives:[o]})),p[g]=m,f.push(0),m++}a.morphAttributes=c,o.morphTargetDictionary=p,o.morphTargetInfluences=f}}function tt(t,e,n){if(t.getComponent)return t.getComponent(e,n);{let i=t.array[e*t.itemSize+n];return t.normalized&&(i=U.denormalize(i,t.array)),i}}function bi(t,e,n,i){t.setComponent?t.setComponent(e,n,i):(t.normalized&&(i=U.normalize(i,t.array)),t.array[e*t.itemSize+n]=i)}function Us(t){var e;const n=Ns(t),i=new Set;for(const h of n)i.has(h.geometry)&&(h.geometry=Hs(h.geometry)),i.add(h.geometry);const r=new Map;for(const h of i){const c=h.getAttribute("skinIndex"),p=(e=r.get(c))!=null?e:new Map;r.set(c,p);const f=h.getAttribute("skinWeight"),m=Vs(c,f);p.set(f,m)}const o=new Map;for(const h of n){const c=Fs(h,r);o.set(h,c)}const s=[];for(const[h,c]of o){let p=!1;for(const f of s)if(Ds(c,f.boneInverseMap)){p=!0,f.meshes.add(h);for(const[g,v]of c)f.boneInverseMap.set(g,v);break}p||s.push({boneInverseMap:c,meshes:new Set([h])})}const l=new Map,a=new Mt,u=new Mt,d=new Mt;for(const h of s){const{boneInverseMap:c,meshes:p}=h,f=Array.from(c.keys()),m=Array.from(c.values()),g=new Ot(f,m),v=u.getOrCreate(g);for(const M of p){const R=M.geometry.getAttribute("skinIndex"),S=a.getOrCreate(R),y=M.skeleton.bones,w=y.map(L=>d.getOrCreate(L)).join(","),P=`${S};${v};${w}`;let T=l.get(P);T==null&&(T=R.clone(),Bs(T,y,f),l.set(P,T)),M.geometry.setAttribute("skinIndex",T)}for(const M of p)M.bind(g,new ie)}}function Ns(t){const e=new Set;return t.traverse(n=>{if(!n.isSkinnedMesh)return;const i=n;e.add(i)}),e}function Vs(t,e){const n=new Set;for(let i=0;i<t.count;i++)for(let r=0;r<t.itemSize;r++){const o=tt(t,i,r);tt(e,i,r)!==0&&n.add(o)}return n}function Fs(t,e){const n=new Map,i=t.skeleton,r=t.geometry,o=r.getAttribute("skinIndex"),s=r.getAttribute("skinWeight"),l=e.get(o),a=l?.get(s);if(!a)throw new Error("Unreachable. attributeUsedIndexSetMap does not know the skin index attribute or the skin weight attribute.");for(const u of a)n.set(i.bones[u],i.boneInverses[u]);return n}function Ds(t,e){for(const[n,i]of t.entries()){const r=e.get(n);if(r!=null&&!ks(i,r))return!1}return!0}function Bs(t,e,n){const i=new Map;for(const o of e)i.set(o,i.size);const r=new Map;for(const[o,s]of n.entries()){const l=i.get(s);r.set(l,o)}for(let o=0;o<t.count;o++)for(let s=0;s<t.itemSize;s++){const l=tt(t,o,s),a=r.get(l);bi(t,o,s,a)}t.needsUpdate=!0}function ks(t,e,n){if(n=n||1e-4,t.elements.length!=e.elements.length)return!1;for(let i=0,r=t.elements.length;i<r;i++)if(Math.abs(t.elements[i]-e.elements[i])>n)return!1;return!0}var Mt=class{constructor(){this._objectIndexMap=new Map,this._index=0}get(t){return this._objectIndexMap.get(t)}getOrCreate(t){let e=this._objectIndexMap.get(t);return e==null&&(e=this._index,this._objectIndexMap.set(t,e),this._index++),e}};function Hs(t){var e,n,i,r;const o=new se;o.name=t.name,o.setIndex(t.index);for(const[s,l]of Object.entries(t.attributes))o.setAttribute(s,l);for(const[s,l]of Object.entries(t.morphAttributes)){const a=s;o.morphAttributes[a]=l.concat()}o.morphTargetsRelative=t.morphTargetsRelative,o.groups=[];for(const s of t.groups)o.addGroup(s.start,s.count,s.materialIndex);return o.boundingSphere=(n=(e=t.boundingSphere)==null?void 0:e.clone())!=null?n:null,o.boundingBox=(r=(i=t.boundingBox)==null?void 0:i.clone())!=null?r:null,o.drawRange.start=t.drawRange.start,o.drawRange.count=t.drawRange.count,o.userData=t.userData,o}function qn(t){if(Object.values(t).forEach(e=>{e?.isTexture&&e.dispose()}),t.isShaderMaterial){const e=t.uniforms;e&&Object.values(e).forEach(n=>{const i=n.value;i?.isTexture&&i.dispose()})}t.dispose()}function Ws(t){const e=t.geometry;e&&e.dispose();const n=t.skeleton;n&&n.dispose();const i=t.material;i&&(Array.isArray(i)?i.forEach(r=>qn(r)):i&&qn(i))}function zs(t){t.traverse(Ws)}function js(t,e){var n,i;console.warn("VRMUtils.removeUnnecessaryJoints: removeUnnecessaryJoints is deprecated. Use combineSkeletons instead. combineSkeletons contributes more to the performance improvement. This function will be removed in the next major version.");const r=(n=e?.experimentalSameBoneCounts)!=null?n:!1,o=[];t.traverse(a=>{a.type==="SkinnedMesh"&&o.push(a)});const s=new Map;let l=0;for(const a of o){const d=a.geometry.getAttribute("skinIndex");if(s.has(d))continue;const h=new Map,c=new Map;for(let p=0;p<d.count;p++)for(let f=0;f<d.itemSize;f++){const m=tt(d,p,f);let g=h.get(m);g==null&&(g=h.size,h.set(m,g),c.set(g,m)),bi(d,p,f,g)}d.needsUpdate=!0,s.set(d,c),l=Math.max(l,h.size)}for(const a of o){const d=a.geometry.getAttribute("skinIndex"),h=s.get(d),c=[],p=[],f=r?l:h.size;for(let g=0;g<f;g++){const v=(i=h.get(g))!=null?i:0;c.push(a.skeleton.bones[v]),p.push(a.skeleton.boneInverses[v])}const m=new Ot(c,p);a.bind(m,new ie)}}function Xs(t,e){const n=t.position.count,i=new Array(n);let r=0;const o=e.array;for(let s=0;s<o.length;s++){const l=o[s];i[l]||(i[l]=!0,r++)}return{isVertexUsed:i,vertexCount:n,verticesUsed:r}}function Gs(t){const e=[],n=[];let i=0;for(let r=0;r<t.length;r++)if(t[r]){const o=i++;e[r]=o,n[o]=r}return{originalIndexNewIndexMap:e,newIndexOriginalIndexMap:n}}function Ys(t,e){var n,i,r,o;e.name=t.name,e.morphTargetsRelative=t.morphTargetsRelative,t.groups.forEach(s=>{e.addGroup(s.start,s.count,s.materialIndex)}),e.boundingBox=(i=(n=t.boundingBox)==null?void 0:n.clone())!=null?i:null,e.boundingSphere=(o=(r=t.boundingSphere)==null?void 0:r.clone())!=null?o:null,e.setDrawRange(t.drawRange.start,t.drawRange.count),e.userData=t.userData}function qs(t,e,n){const i=e.array,r=new i.constructor(i.length);for(let o=0;o<i.length;o++){const s=i[o];r[o]=n[s]}t.setIndex(new z(r,e.itemSize,e.normalized))}function nt(t,e,n){const i=t.constructor,r=new i(e.length*n);let o=!0;for(let s=0;s<e.length;s++){const a=e[s]*n,u=s*n;for(let d=0;d<n;d++){const h=t[a+d];r[u+d]=h,o=o&&h===0}}return[r,o]}function Qs(t){var e;const n=new Map,i=[];for(const[r,o]of Object.entries(t))if(o.isInterleavedBufferAttribute){const s=o,l=s.data,a=(e=n.get(l))!=null?e:[];n.set(l,a),a.push([r,s])}else{const s=o;i.push([r,s])}return[n,i]}function $s(t,e,n){const[i,r]=Qs(e);for(const[o,s]of i){const l=o.array,{stride:a}=o,[u]=nt(l,n,a),d=new si(u,a);d.setUsage(o.usage);for(const[h,c]of s){const{itemSize:p,offset:f,normalized:m}=c,g=new ai(d,p,f,m);t.setAttribute(h,g)}}for(const[o,s]of r){const l=s.array,{itemSize:a,normalized:u}=s,[d]=nt(l,n,a);t.setAttribute(o,new z(d,a,u))}}function Zs(t){var e;const n=new Map,i=[];for(const[r,o]of Object.entries(t)){const s=r;for(let l=0;l<o.length;l++){const a=o[l];if(a.isInterleavedBufferAttribute){const u=a,d=u.data,h=(e=n.get(d))!=null?e:[];n.set(d,h),h.push([s,l,u])}else{const u=a;i.push([s,l,u])}}}return[n,i]}function Js(t,e,n){var i,r;let o=!0;const[s,l]=Zs(e),a={};for(const[u,d]of s){const h=u.array,{stride:c}=u,[p,f]=nt(h,n,c);o=o&&f;const m=new si(p,c);m.setUsage(u.usage);for(const[g,v,M]of d){const{itemSize:R,offset:S,normalized:y}=M,w=new ai(m,R,S,y);(i=a[g])!=null||(a[g]=[]),a[g][v]=w}}for(const[u,d,h]of l){const c=h,p=c.array,{itemSize:f,normalized:m}=c,[g,v]=nt(p,n,f);o=o&&v,(r=a[u])!=null||(a[u]=[]),a[u][d]=new z(g,f,m)}t.morphAttributes=o?{}:a}function Ks(t){const e=new Map;t.traverse(n=>{if(!n.isMesh)return;const i=n,r=i.geometry,o=r.index;if(o==null)return;const s=e.get(r);if(s!=null){i.geometry=s;return}const{isVertexUsed:l,vertexCount:a,verticesUsed:u}=Xs(r.attributes,o);if(u===a)return;const{originalIndexNewIndexMap:d,newIndexOriginalIndexMap:h}=Gs(l),c=new se;Ys(r,c),e.set(r,c),qs(c,o,d),$s(c,r.attributes,h),Js(c,r.morphAttributes,h),i.geometry=c}),Array.from(e.keys()).forEach(n=>{n.dispose()})}function ea(t){var e;((e=t.meta)==null?void 0:e.metaVersion)==="0"&&(t.scene.rotation.y=Math.PI)}var oe=class{constructor(){}};oe.combineMorphs=Os;oe.combineSkeletons=Us;oe.deepDispose=zs;oe.removeUnnecessaryJoints=js;oe.removeUnnecessaryVertices=Ks;oe.rotateVRM0=ea;/*!
 * @pixiv/three-vrm-core v3.5.5
 * The implementation of core features of VRM, for @pixiv/three-vrm
 *
 * Copyright (c) 2019-2026 pixiv Inc.
 * @pixiv/three-vrm-core is distributed under MIT License
 * https://github.com/pixiv/three-vrm/blob/release/LICENSE
 *//*!
 * @pixiv/three-vrm-materials-mtoon v3.5.5
 * MToon (toon material) module for @pixiv/three-vrm
 *
 * Copyright (c) 2019-2026 pixiv Inc.
 * @pixiv/three-vrm-materials-mtoon is distributed under MIT License
 * https://github.com/pixiv/three-vrm/blob/release/LICENSE
 *//*!
 * @pixiv/three-vrm-materials-hdr-emissive-multiplier v3.5.5
 * Support VRMC_hdr_emissiveMultiplier for @pixiv/three-vrm
 *
 * Copyright (c) 2019-2026 pixiv Inc.
 * @pixiv/three-vrm-materials-hdr-emissive-multiplier is distributed under MIT License
 * https://github.com/pixiv/three-vrm/blob/release/LICENSE
 *//*!
 * @pixiv/three-vrm-materials-v0compat v3.5.5
 * VRM0.0 materials compatibility layer plugin for @pixiv/three-vrm
 *
 * Copyright (c) 2019-2026 pixiv Inc.
 * @pixiv/three-vrm-materials-v0compat is distributed under MIT License
 * https://github.com/pixiv/three-vrm/blob/release/LICENSE
 *//*!
 * @pixiv/three-vrm-node-constraint v3.5.5
 * Node constraint module for @pixiv/three-vrm
 *
 * Copyright (c) 2019-2026 pixiv Inc.
 * @pixiv/three-vrm-node-constraint is distributed under MIT License
 * https://github.com/pixiv/three-vrm/blob/release/LICENSE
 *//*!
 * @pixiv/three-vrm-springbone v3.5.5
 * Spring bone module for @pixiv/three-vrm
 *
 * Copyright (c) 2019-2026 pixiv Inc.
 * @pixiv/three-vrm-springbone is distributed under MIT License
 * https://github.com/pixiv/three-vrm/blob/release/LICENSE
 */const ta=[["Hips","hips","Spine02"],["Spine02","spine","Spine01"],["Spine01","chest","Spine"],["Spine","upperChest","neck"],["neck","neck","Head"],["Head","head","head_end"],["LeftShoulder","leftShoulder","LeftArm"],["LeftArm","leftUpperArm","LeftForeArm"],["LeftForeArm","leftLowerArm","LeftHand"],["LeftHand","leftHand",null],["RightShoulder","rightShoulder","RightArm"],["RightArm","rightUpperArm","RightForeArm"],["RightForeArm","rightLowerArm","RightHand"],["RightHand","rightHand",null],["LeftUpLeg","leftUpperLeg","LeftLeg"],["LeftLeg","leftLowerLeg","LeftFoot"],["LeftFoot","leftFoot","LeftToeBase"],["LeftToeBase","leftToes",null],["RightUpLeg","rightUpperLeg","RightLeg"],["RightLeg","rightLowerLeg","RightFoot"],["RightFoot","rightFoot","RightToeBase"],["RightToeBase","rightToes",null]],na={hips:"spine",spine:"chest",chest:"upperChest",upperChest:"neck",neck:"head",leftShoulder:"leftUpperArm",leftUpperArm:"leftLowerArm",leftLowerArm:"leftHand",rightShoulder:"rightUpperArm",rightUpperArm:"rightLowerArm",rightLowerArm:"rightHand",leftUpperLeg:"leftLowerLeg",leftLowerLeg:"leftFoot",leftFoot:"leftToes",rightUpperLeg:"rightLowerLeg",rightLowerLeg:"rightFoot",rightFoot:"rightToes"},Qn=.03,ia=.1,Ue=new _,Ii=new _;function ze(t,e,n){return n.copy(e.getWorldPosition(Ii)).sub(t.getWorldPosition(Ue)).normalize()}function ra(t,e,n,i={}){const r=n.humanoid,o=new Map;if(!r)return o;t.updateWorldMatrix(!0,!0),n.scene.updateWorldMatrix(!0,!0);const s=[],l=new Map;for(const[x,E,b]of ta){const I=t.getObjectByName(x),N=r.getNormalizedBoneNode(E);if(!I||!N)continue;const B=b?t.getObjectByName(b):null,V=na[E],O=V?r.getNormalizedBoneNode(V):null,k=new _,W=new _;B&&O?(ze(I,B,k),ze(N,O,W)):I.parent&&N.parent&&(ze(I.parent,I,k),ze(N.parent,N,W));const D=new A;k.lengthSq()>0&&W.lengthSq()>0&&D.setFromUnitVectors(W,k),s.push({source:I,target:N,sourceRestInverse:I.getWorldQuaternion(new A).invert(),aligned:D.multiply(N.getWorldQuaternion(new A)),parent:-1,parentRest:N.parent?N.parent.getWorldQuaternion(new A):new A}),l.set(N,s.length-1)}for(const x of s)x.parent=x.target.parent?l.get(x.target.parent)??-1:-1;if(s.length===0)return o;const a=s[0].source,u=s[0].target,d=a.getWorldPosition(new _),h=u.position.clone(),c=t.getObjectByName("LeftFoot"),p=r.getNormalizedBoneNode("leftFoot"),f=c?d.y-c.getWorldPosition(Ue).y:1,m=p?u.getWorldPosition(Ue).y-p.getWorldPosition(Ii).y:f,g=f>1e-4?m/f:1,v=u.parent?u.parent.getWorldQuaternion(new A).invert():new A,M=["LeftFoot","RightFoot","LeftToeBase","RightToeBase"].map(x=>t.getObjectByName(x)).filter(x=>!!x),R=M.map(x=>x.getWorldPosition(Ue).y),S=["leftFoot","rightFoot"].map(x=>r.getNormalizedBoneNode(x)).filter(x=>!!x),y=i.fps??30,w=new Ut(t),P=new A,T=new A,L=new _;for(const x of e){const E=Math.max(2,Math.round(x.duration*y)+1),b=new Float32Array(E),I=s.map(()=>new Float32Array(E*4)),N=new Float32Array(E*3),B=s.map(()=>new A),V=s.map(()=>new A),O=i.airborne?.has(x.name)??!1,k=new Float32Array(E);w.stopAllAction();const W=w.clipAction(x);W.setLoop(li,1),W.clampWhenFinished=!0,W.play();for(let H=0;H<E;H++){const Y=Math.min(x.duration,H/y);b[H]=Y,w.setTime(Y),t.updateWorldMatrix(!0,!0),s.forEach((j,G)=>{j.source.getWorldQuaternion(P),T.multiplyQuaternions(P,j.sourceRestInverse),B[G].multiplyQuaternions(T,j.aligned)}),s.forEach((j,G)=>{const ae=j.parent>=0?B[j.parent]:j.parentRest,X=T.copy(ae).invert().multiply(B[G]);H>0&&X.dot(V[G])<0&&X.set(-X.x,-X.y,-X.z,-X.w),V[G].copy(X),X.toArray(I[G],H*4)}),a.getWorldPosition(L).sub(d).multiplyScalar(g),L.applyQuaternion(v).add(h),L.toArray(N,H*3),O&&M.length>0&&(k[H]=Math.min(...M.map((j,G)=>j.getWorldPosition(Ue).y-R[G])))}W.stop(),w.uncacheClip(x);const D=s.map((H,Y)=>new Lr(`${H.target.name}.quaternion`,b,I[Y])),fe=new br(`${u.name}.position`,b,N);D.push(fe);const re=new Ir(x.name,x.duration,D);Dr(re,u.name,O);const Z=i.gaits?.has(x.name)?sa(n.scene,re,S,s,y):0,J=O&&M.length>0?oa(b,k):void 0;o.set(x.name,J?{clip:re,groundSpeed:Z,flight:J}:{clip:re,groundSpeed:Z})}return w.stopAllAction(),w.setTime(0),t.updateWorldMatrix(!0,!0),o}function oa(t,e){const n=Math.min(t.length,e.length);if(n<3)return;let i=0;for(let s=1;s<n;s++)e[s]>e[i]&&(i=s);if(e[i]<ia)return;let r=i;for(;r>0&&e[r-1]>Qn;)r--;let o=i;for(;o<n-1&&e[o]>Qn;)o++;return{takeoff:t[Math.max(0,r-1)],touchdown:t[o]}}function sa(t,e,n,i,r){if(n.length<2)return 0;const o=i.map(c=>[c.target.quaternion.clone(),c.target.position.clone()]),s=new Ut(t);s.clipAction(e).play();const l=Math.max(8,Math.round(e.duration*r)),a=n.map(()=>[]);for(let c=0;c<=l;c++)s.setTime(e.duration*c/l),t.updateWorldMatrix(!0,!0),n.forEach((p,f)=>a[f].push(p.getWorldPosition(new _)));s.stopAllAction(),s.uncacheRoot(t),i.forEach((c,p)=>{c.target.quaternion.copy(o[p][0]),c.target.position.copy(o[p][1])}),t.updateWorldMatrix(!0,!0);const u=e.duration/l;let d=0,h=0;for(const c of a){const p=Math.min(...c.map(g=>g.y)),f=Math.max(...c.map(g=>g.y)),m=p+(f-p)*.15;for(let g=1;g<c.length;g++){const v=c[g-1],M=c[g];v.y>m||M.y>m||(d+=Math.hypot(M.x-v.x,M.z-v.z)/u,h++)}}return h>0?d/h:0}const je={top:[88,22,36],trousers:[100,78,62],trousersShade:new $("#cdc3bd")};function aa(t){if(typeof document>"u")return;const e=new Map,n=ua(je.top),i=da(je.trousers);t.traverse(r=>{const o=r;if(o.isMesh)for(const s of Array.isArray(o.material)?o.material:[o.material]){const l=s;if(/_Body_/.test(s.name)&&o.isSkinnedMesh){const u=ha(o,je.top);if(!u)continue;for(const d of["map","shadeMultiplyTexture"]){const h=l[d];if(!h)continue;e.has(h)||e.set(h,$n(h,u));const c=e.get(h);c&&(l[d]=c)}continue}const a=/_Tops_/.test(s.name)?n:/_Bottoms_/.test(s.name)?i:null;if(a){a===i&&l.shadeColorFactor?.copy(je.trousersShade);for(const u of["map","shadeMultiplyTexture"]){const d=l[u];if(!d)continue;e.has(d)||e.set(d,$n(d,a));const h=e.get(d);h&&(l[u]=h)}}}})}const la=1024;function $n(t,e){const n=t.image,i=n?.width??0,r=n?.height??0;if(!n||i===0||r===0)return null;const o=Math.min(1,la/Math.max(i,r)),s=Math.round(i*o),l=Math.round(r*o),a=document.createElement("canvas");a.width=s,a.height=l;const u=a.getContext("2d",{willReadFrequently:!0});if(!u)return null;u.drawImage(n,0,0,s,l);const d=u.getImageData(0,0,s,l).data;e(d,s,l);const h=new Cr(new Uint8Array(d.buffer),s,l,Or);return h.name=`${t.name||"cloth"}_dressed`,h.flipY=t.flipY,h.colorSpace=t.colorSpace,h.wrapS=t.wrapS,h.wrapT=t.wrapT,h.magFilter=Ur,h.minFilter=Nr,h.generateMipmaps=!0,h.anisotropy=Math.max(t.anisotropy,4),h.channel=t.channel,h.needsUpdate=!0,h}const ot=(t,e)=>.2126*t[e]+.7152*t[e+1]+.0722*t[e+2];function Dt(t,e){let n=0,i=0;for(let r=0;r<t.length;r+=4)e(r)&&(n+=ot(t,r),i++);return i>0?n/i:1}function ua(t){return(e,n)=>{const i=Dt(e,o=>e[o+3]>128),r=Math.max(4,Math.round(n/96));for(let o=0;o<e.length;o+=4){if(e[o+3]===0){e[o]=t[0],e[o+1]=t[1],e[o+2]=t[2];continue}const s=U.clamp(1-(1-ot(e,o)/i)*.6,.7,1.08),l=o/4%n,a=.5+.5*Math.cos((l+.5)/r*Math.PI*2),u=s*(1-.16*a);for(let d=0;d<3;d++)e[o+d]=t[d]*u}}}function da(t){return e=>{const n=r=>{const o=e[r];return o>e[r+2]+18&&o-Math.min(e[r+1],e[r+2])>24},i=Dt(e,r=>!n(r));for(let r=0;r<e.length;r+=4){if(n(r))continue;const o=U.clamp(.55+.45*(ot(e,r)/i),.45,1.2);for(let s=0;s<3;s++)e[r+s]=t[s]*o}}}const Xe=.9,be=.74;function ha(t,e){const n=t.geometry,i=n.getAttribute("position"),r=n.getAttribute("uv"),o=n.getAttribute("skinIndex"),s=n.getAttribute("skinWeight"),l=n.index;if(!i||!r||!o||!s||!l)return null;const a=t.skeleton.bones,u=(v,M)=>a.findIndex(R=>R.name===`J_Bip_${v}_${M}`),d=["L","R"].map(v=>({shoulder:u(v,"Shoulder"),upper:u(v,"UpperArm"),lower:u(v,"LowerArm")}));if(d.some(v=>v.upper<0||v.lower<0))return null;const h=v=>new _().setFromMatrixPosition(new ie().copy(t.skeleton.boneInverses[v]).invert()).applyMatrix4(t.bindMatrixInverse),c=d.map(v=>{const M=h(v.upper);return{from:M,along:h(v.lower).sub(M)}}),p=i.count,f=new Float32Array(p),m=new Float32Array(p),g=new _;for(let v=0;v<p;v++){let M=0,R=0;for(let y=0;y<2;y++){let w=0;for(let P=0;P<4;P++){const T=o.getComponent(v,P),L=s.getComponent(v,P);T===d[y].upper||T===d[y].lower?w+=L:T===d[y].shoulder&&(w+=L*.8)}w>M&&(M=w,R=y)}f[v]=M;const S=c[R];g.fromBufferAttribute(i,v).sub(S.from),m[v]=g.dot(S.along)/S.along.lengthSq()}return(v,M,R)=>{const S=new Float32Array(M*R),y=new Float32Array(M*R);for(let T=0;T+2<l.count;T+=3){const L=l.getX(T),x=l.getX(T+1),E=l.getX(T+2);if(Math.max(f[L],f[x],f[E])<.3)continue;const b=r.getX(L)*M-.5,I=r.getY(L)*R-.5,N=r.getX(x)*M-.5,B=r.getY(x)*R-.5,V=r.getX(E)*M-.5,O=r.getY(E)*R-.5,k=(N-b)*(O-I)-(V-b)*(B-I);if(Math.abs(k)<1e-9)continue;const W=Math.max(0,Math.floor(Math.min(b,N,V))),D=Math.min(M-1,Math.ceil(Math.max(b,N,V))),fe=Math.max(0,Math.floor(Math.min(I,B,O))),re=Math.min(R-1,Math.ceil(Math.max(I,B,O)));for(let Z=fe;Z<=re;Z++)for(let J=W;J<=D;J++){const H=((J-b)*(O-I)-(V-b)*(Z-I))/k,Y=((N-b)*(Z-I)-(J-b)*(B-I))/k,j=1-H-Y;if(j<-.02||H<-.02||Y<-.02)continue;const G=j*f[L]+H*f[x]+Y*f[E],ae=j*m[L]+H*m[x]+Y*m[E],X=U.smoothstep(G,.42,.55)*(1-U.smoothstep(ae,Xe-.012,Xe+.012))*U.smoothstep(ae,-.6,-.5),me=Z*M+J;X>S[me]&&(S[me]=X,y[me]=ae)}}const w=Dt(v,T=>S[T/4]>.5),P=Math.max(3,Math.round(M/110));for(let T=0;T<M*R;T++){const L=S[T];if(L<=0)continue;const x=T*4,E=y[T],b=U.clamp(1-(1-ot(v,x)/w)*.6,.7,1.08),I=U.smoothstep(E,be-.008,be+.008),N=.5+.5*Math.cos((T%M+.5)/P*Math.PI*2),B=.5+.5*Math.cos((E-be)/(Xe-be)*Math.PI*2*3);let V=b*(1-.16*(N*(1-I)+B*I));V*=1+.2*I,V*=1-.35*Math.exp(-(((E-be)/.012)**2)),V*=1-.3*Math.exp(-(((E-Xe)/.01)**2));for(let O=0;O<3;O++)v[x+O]=v[x+O]+(e[O]*V-v[x+O])*L}}}const Q=(t,e,n,i)=>t+(e-t)*(1-Math.exp(-n*i)),xt=new A,Zn=new A,ca=new _,Ge=new it,Jn=new Vr,Kn=new _,yt=new _,wt=new A,Ye=new _,ei=new _,ti=new _,ni=new _,Tt=new _,Rt=new _,ii=new _,qe=new _,ri=new _,pa=.12,fa=["hips","spine","chest","upperChest","neck","head","leftShoulder","rightShoulder","leftUpperArm","leftLowerArm","leftHand","rightUpperArm","rightLowerArm","rightHand","leftUpperLeg","leftLowerLeg","leftFoot","leftToes","rightUpperLeg","rightLowerLeg","rightFoot","rightToes","leftThumbMetacarpal","leftThumbProximal","leftThumbDistal","leftIndexProximal","leftIndexIntermediate","leftIndexDistal","leftMiddleProximal","leftMiddleIntermediate","leftMiddleDistal","leftRingProximal","leftRingIntermediate","leftRingDistal","leftLittleProximal","leftLittleIntermediate","leftLittleDistal","rightThumbMetacarpal","rightThumbProximal","rightThumbDistal","rightIndexProximal","rightIndexIntermediate","rightIndexDistal","rightMiddleProximal","rightMiddleIntermediate","rightMiddleDistal","rightRingProximal","rightRingIntermediate","rightRingDistal","rightLittleProximal","rightLittleIntermediate","rightLittleDistal"],ma=["Index","Middle","Ring","Little"],ga=["Proximal","Intermediate","Distal"],F=-1,Ie=-F,St=1.5,Me=1.25,oi=.2;class Ci{definition;object3D;vrm;bones=new Map;rest=new Map;baseColours=new Map;captured=null;clip="idle";pose=De.idle;current={...De.idle};phase=0;carrying=!1;hipRestY=0;hipRestX=0;clipTime=0;motion={speed:0,verticalSpeed:0,grounded:!0,turnRate:0};effort=0;airborne=0;hipSink=0;lastDt=1/60;bank=0;legLength=.85;foot={thighLength:.44,shinLength:.41,toeLength:.15,heelLength:.07};legAmp=0;speed=0;stance=.62;fallSpeed=0;landForce=0;petTime=0;hipRestZ=0;prevForward=new _;hasPrevForward=!1;blinkTimer=1+Math.random()*3;blinkValue=0;expression="neutral";expressionValue=0;expressionHold=0;lookTarget=new we;springCentre=new we;springsPlaced=!1;constructor(e,n,i){this.vrm=e,this.object3D=e.scene;for(const u of fa){const d=e.humanoid?.getNormalizedBoneNode(u)??null;d&&(this.bones.set(u,d),this.rest.set(u,d.quaternion.clone()))}const r=this.bones.get("hips");this.hipRestY=r?.position.y??0,this.hipRestX=r?.position.x??0,this.hipRestZ=r?.position.z??0;const o=this.bones.get("leftUpperLeg"),s=this.bones.get("leftLowerLeg"),l=this.bones.get("leftFoot"),a=this.bones.get("leftToes");if(o&&s&&l){e.scene.updateWorldMatrix(!0,!0),o.getWorldPosition(ni),s.getWorldPosition(Rt),l.getWorldPosition(Tt);const u=ni.distanceTo(Rt),d=Rt.distanceTo(Tt);if(u>.05&&d>.05&&(this.foot.thighLength=u,this.foot.shinLength=d,this.legLength=u+d),a){a.getWorldPosition(ii);const h=Tt.distanceTo(ii);h>.02&&(this.foot.toeLength=h,this.foot.heelLength=h*.45)}}if(e.scene.add(this.lookTarget),e.lookAt&&(e.lookAt.target=this.lookTarget),e.springBoneManager){for(const u of e.springBoneManager.joints)u.center=this.springCentre;e.springBoneManager.setInitState()}e.scene.traverse(u=>{const d=u;if(d.isMesh)for(const h of Array.isArray(d.material)?d.material:[d.material]){const c=h;c.color&&!this.baseColours.has(h)&&this.baseColours.set(h,c.color.clone())}}),this.definition={id:"aria_vrm",displayName:n,height:i,source:{kind:"gltf",url:"assets/characters/aria.vrm"},notes:{origin:"VRoid Studio export (VRM 0.0).",animation:"No clips in the file; locomotion, face and gaze are all generated."}}}static async load(e,n="Aria Chen",i){try{const r=new sn;r.register(a=>new Is(a));const s=(await r.loadAsync(e)).userData.vrm;if(!s)return console.warn(`[VRM] ${e} loaded but contains no VRM extension`),null;oe.rotateVRM0(s),oe.combineMorphs(s),s.scene.traverse(a=>{const u=a;u.isMesh&&(u.castShadow=!1,u.receiveShadow=!0,u.frustumCulled=!1)}),aa(s.scene),Jn.setFromObject(s.scene),Jn.getSize(Kn);const l=new Ci(s,n,Kn.y||1.65);return i&&await l.attachMotion(i),l}catch(r){return console.warn(`[VRM] could not load ${e}`,r),null}}async attachMotion(e){try{const n=await new sn().loadAsync(e.url),i=new Map;for(const[u,d]of Object.entries(e.clips))d&&!i.has(d)&&i.set(d,u);const r=u=>new Set([...i].filter(([,d])=>u.has(d)).map(([d])=>d)),o=ra(n.scene,n.animations,this.vrm,{gaits:r(cn),airborne:r(Br)});if(o.size===0)return;this.definition={...this.definition,clips:e.clips,...e.fallback?{fallback:e.fallback}:{},notes:{...this.definition.notes,animation:`Captured clips from ${e.url}, retargeted onto the normalized rig; fingers, face and gaze generated.`}};const s=new Ut(this.vrm.scene),l=e.clips.jump_start,a=l?o.get(l):void 0;this.captured={mixer:s,clips:o,resolver:new kr(this.definition,new Set(o.keys())),jump:a?.flight?{action:s.clipAction(a.clip),...a.flight}:null,action:null,source:"",role:"idle"},this.playCaptured(this.captured,this.clip,!0)}catch(n){console.warn("[VRM] captured motion unavailable; using the generated gait",n),this.captured=null}}get usesCapturedMotion(){return this.captured!==null}capturedClip(e){return this.captured?.clips.get(e)}get height(){return this.definition.height}play(e,n=!1){this.clip===e&&!n||(this.clip=e,this.clipTime=0,this.carrying=e.startsWith("carry")||e==="handoff",this.pose=De[Wr[e]??"idle"]??De.idle,e==="land"&&(this.landForce=Math.max(.25,Math.min(1,this.fallSpeed/9)),this.fallSpeed=0),e==="land"&&this.setExpression("relaxed",.5),(e==="celebrate"||e==="emote_cheer")&&this.setExpression("happy",2.2),e==="handoff"&&this.setExpression("happy",1.6),this.captured&&this.playCaptured(this.captured,e,n))}playCaptured(e,n,i){const r=e.jump;if(r&&(n==="jump_start"||n==="fall"||n==="land")){const o=e.action===r.action&&(e.role==="jump_start"||e.role==="fall");if(n==="land"){if(!o){this.playResolved(e,"land",!1);return}r.action.paused=!1,r.action.time=Math.max(r.action.time,r.touchdown)}else if(!o||i&&n==="jump_start"){const s=n==="jump_start",l=s?Math.max(0,r.takeoff-.08):Math.max(0,r.touchdown-.3);this.fadeTo(e,r.action,l,!1,s?.1:oi)}e.source=r.action.getClip().name,e.role=n;return}this.playResolved(e,n,i)}playResolved(e,n,i){const r=e.resolver.resolve(n),o=r?e.clips.get(r.sourceName):void 0;if(!r||!o)return;const s=e.mixer.clipAction(o.clip);(s!==e.action||i)&&this.fadeTo(e,s,0,Hr.has(r.via),oi),e.source=r.sourceName,e.role=r.via}fadeTo(e,n,i,r,o){n.reset(),n.setLoop(r?Fr:li,1/0),n.clampWhenFinished=!r,n.timeScale=1,n.time=i,n.play();const s=e.action;s&&s!==n&&s.crossFadeTo(n,o,!1),e.action=n}setExpression(e,n=1.5){this.expression=e,this.expressionHold=n}setLocomotion(e){this.motion=e}update(e){this.clipTime+=e,this.lastDt=e,this.captured?this.updateCaptured(e,this.captured):this.updateGenerated(e),this.posePetting(e),this.updateFace(e),this.vrm.humanoid?.update(),this.vrm.expressionManager?.update(),this.vrm.lookAt?.update(e),this.updateSprings(e);for(const n of this.vrm.materials??[])n.update?.(e)}updateCaptured(e,n){const i=this.motion;this.speed=Q(this.speed,i.grounded?i.speed:0,9,e);const r=n.action,o=cn.has(n.role)?n.clips.get(n.source)?.groundSpeed:void 0;if(r&&o){const l=this.object3D.getWorldScale(ca).x||1;r.timeScale=U.clamp(this.speed/(o*l),.55,1.9)}const s=n.jump;s&&r===s.action&&n.role!=="land"&&(r.paused=!i.grounded&&r.time>=s.touchdown-.06),n.mixer.update(e),this.poseFingers(Math.min(1,this.speed/4.6))}updateGenerated(e){const i=this.current,r=this.pose;i.elbow=Q(i.elbow,r.elbow,9,e),i.lean=Q(i.lean,r.lean,9,e),i.bob=Q(i.bob,r.bob,9,e),i.shoulder=Q(i.shoulder,r.shoulder,9,e);const o=this.motion,s=this.clip==="glide"||this.clip==="glide_in";this.airborne=Q(this.airborne,!o.grounded&&!s?1:0,11,e),o.grounded||(this.fallSpeed=Math.max(this.fallSpeed,-o.verticalSpeed)),o.grounded&&(this.phase=ur(this.phase+dr(o.speed,e))),this.speed=Q(this.speed,o.grounded?o.speed:0,9,e);const l=this.speed;o.grounded&&l<.4&&(this.phase=Q(this.phase,hr(this.phase),7,e));const a=o.grounded?Math.min(1,l/.6):0;this.effort=Q(this.effort,a,12,e),this.stance=cr(l),this.legAmp=pr(fr(l),this.legLength)*this.effort;const u=.17+.28*Math.min(1,l/5.2);this.trackTurn(e),this.poseLegs(this.legAmp,this.effort,this.stance),this.poseArms(u*this.effort,i),this.poseSpine(i,this.effort),this.poseLanding()}poseLegs(e,n,i){const r=an(this.motion.verticalSpeed),o=this.airborne,s=(l,a,u)=>{const d=_r(this.phase+a,e,i);let h=d.thigh,c=d.knee,p=d.ankle;if(o>.001){const m=r.tuck*.9+r.reach*(.35+u*.3),g=r.tuck*1.3+r.reach*(.35-u*.2),v=r.tuck*.2-r.reach*.35;h=h+(m-h)*o,c=c+(g-c)*o,p=p+(v-p)*o}const f=Ie*h+F*c;this.rotate(`${l}UpperLeg`,Ie*h,0,0),this.rotate(`${l}LowerLeg`,F*c,0,0),this.rotate(`${l}Foot`,-f+F*p,0,0),this.rotate(`${l}Toes`,F*Math.max(0,p)*.7*n,0,0)};s("left",0,1),s("right",.5,-1)}poseArms(e,n){const r=an(this.motion.verticalSpeed),o=this.airborne,s=Math.min(1,this.speed/4.6),l=(a,u,d)=>{const h=vr(this.phase+u);let c=h*e+n.shoulder,f=n.elbow-.4*s-Math.max(0,-h)*e*.5,m=Me+.12;if(o>.001){const g=.5*r.rise-.12*r.fall,v=-.3-.4*r.fall,M=Me+.12-.8*r.fall-.18*r.rise;c=c+(g-c)*o,f=f+(v-f)*o,m=m+(M-m)*o}this.rotate(`${a}UpperArm`,F*c,0,d*m),this.rotate(`${a}LowerArm`,0,d*f,0),this.rotate(`${a}Hand`,0,d*f*.25,0)};l("left",0,1),l("right",.5,-1),this.poseFingers(s),this.carrying&&(this.rotate("rightUpperArm",F*-1,0,-Me*.72),this.rotate("rightLowerArm",F*-.95,0,0),this.rotate("rightHand",F*-.2,0,0))}poseFingers(e){const n=Math.sin(this.clipTime*1.1)*.02;for(const i of["left","right"]){const r=i==="left"?1:-1;let o=.28+.34*e+n,s=.05;this.carrying&&i==="right"&&(o=.62,s=.16),ma.forEach((a,u)=>{const d=1+u*.13,h=[.85,1.15,.7];ga.forEach((c,p)=>{this.rotate(`${i}${a}${c}`,0,r*o*d*(h[p]??1),p===0?r*s*(u-1.5)*.5:0)})});const l=o*.5;this.rotate(`${i}ThumbMetacarpal`,0,0,-r*(.25+l*.4)),this.rotate(`${i}ThumbProximal`,0,r*l*.7,0),this.rotate(`${i}ThumbDistal`,0,r*l*.6,0)}}poseSpine(e,n){const i=mr(this.phase),r=i*.16*n,o=Math.min(1,this.speed/5.2)*.32*(1-this.airborne),s=e.lean+o;this.rotate("hips",0,r,this.bank*.35),this.rotate("spine",F*s*.35,-r*.5,this.bank*.3),this.rotate("chest",F*s*.45,-r*.8,this.bank*.25),this.rotate("upperChest",F*s*.2,-r*.4,0),this.rotate("neck",F*-s*.5,r*.6+this.bank*.5,-this.bank*.25);const l=this.bones.get("hips");if(!l)return;const a=gr(this.phase,this.legAmp,this.stance,this.foot);this.hipSink=Q(this.hipSink,a,16,this.lastDt),l.position.y=this.hipRestY-this.hipSink*(1-this.airborne)+e.bob*Math.max(0,1-n),l.position.x=this.hipRestX+i*.026*n,l.position.z=this.hipRestZ}trackTurn(e){this.object3D.getWorldQuaternion(wt),Ye.set(0,0,1).applyQuaternion(wt),ei.set(0,1,0).applyQuaternion(wt);let n=0;this.hasPrevForward&&e>1e-5&&(ti.copy(this.prevForward).cross(Ye),n=Math.atan2(ti.dot(ei),this.prevForward.dot(Ye))/e),this.prevForward.copy(Ye),this.hasPrevForward=!0;const i=Math.max(-.35,Math.min(.35,n*.12))*this.effort;this.bank=Q(this.bank,i,6,e)}posePetting(e){if(this.petTime<=0)return;this.petTime=Math.max(0,this.petTime-e);const n=1-this.petTime/St,r=n<.25?Math.sin(n/.25*Math.PI*.5):n<.7?1:Math.cos((n-.7)/.3*Math.PI*.5),o=1.15,s=.95;for(const d of["left","right"])this.blend(`${d}UpperLeg`,Ie*s,0,0,r),this.blend(`${d}LowerLeg`,F*o,0,0,r),this.blend(`${d}Foot`,.19999999999999996,0,0,r);const l=this.bones.get("hips");l&&(l.position.y+=(this.hipRestY-.42-l.position.y)*r,l.position.z+=(this.hipRestZ-.12-l.position.z)*r),this.blend("hips",0,0,0,r),this.blend("spine",F*.45,0,0,r),this.blend("chest",F*.22,0,0,r),this.blend("upperChest",0,0,0,r),this.blend("neck",F*.3,0,0,r);const a=1,u=-1;this.blend("rightShoulder",0,0,0,r),this.blend("rightUpperArm",F*-.72,0,-1.57,r),this.blend("rightLowerArm",0,u*-.75,0,r),this.blend("rightHand",0,u*-.35,0,r),this.blend("leftShoulder",0,0,0,r),this.blend("leftUpperArm",F*-.35,0,Me+.12+.15,r),this.blend("leftLowerArm",0,a*-.9,0,r),this.blend("leftHand",0,0,0,r)}blend(e,n,i,r,o){const s=this.bones.get(e),l=this.rest.get(e);!s||!l||(Ge.set(n,i,r,"XYZ"),Zn.copy(l).multiply(xt.setFromEuler(Ge)),s.quaternion.slerp(Zn,o))}petGesture(){this.petTime=St,this.setExpression("happy",St+.6)}poseLanding(){if(this.clip!=="land")return;const e=Math.max(0,1-this.clipTime*3.2)*this.landForce;if(e<=.001)return;const n=.55*e,i=.95*e,r=Ie*n+F*i;for(const s of["left","right"])this.rotate(`${s}UpperLeg`,Ie*n,0,0),this.rotate(`${s}LowerLeg`,F*i,0,0),this.rotate(`${s}Foot`,-r,0,0);this.rotate("leftUpperArm",F*-.35*e,0,Me+.12-.25*e),this.rotate("rightUpperArm",F*-.35*e,0,-(Me+.12-.25*e)),this.rotate("spine",F*.22*e,0,0);const o=this.bones.get("hips");o&&(o.position.y=this.hipRestY-.11*e)}updateFace(e){const n=this.vrm.expressionManager;if(!n)return;this.blinkTimer-=e,this.blinkTimer<=0&&(this.blinkTimer=1.8+Math.random()*4,this.blinkValue=1),this.blinkValue=Math.max(0,this.blinkValue-e*7.5),n.setValue("blink",Math.min(1,this.blinkValue*1.6)),this.expressionHold>0&&(this.expressionHold-=e,this.expressionHold<=0&&(this.expression="neutral"));const i=this.expression==="neutral"?0:1;this.expressionValue=Q(this.expressionValue,i,6,e);for(const r of["happy","relaxed","sad"])n.setValue(r,this.expression===r?this.expressionValue:0)}updateSprings(e){const n=this.vrm.springBoneManager;if(!n)return;const i=this.vrm.scene;i.updateWorldMatrix(!0,!1),qe.setFromMatrixPosition(i.matrixWorld);const r=this.springCentre,o=!this.springsPlaced||r.position.distanceToSquared(qe)>4;o?r.position.copy(qe):r.position.lerp(qe,1-Math.exp(-Math.max(e,0)/pa)),r.updateMatrixWorld(!0),ri.set(0,-1,0).transformDirection(i.matrixWorld);for(const s of n.joints)s.settings.gravityDir.copy(ri);if(o){n.reset(),this.springsPlaced=!0;return}n.update(Math.min(e,1/30))}lateUpdate(e){e.getWorldPosition(yt),this.lookTarget.parent?.worldToLocal(yt),this.lookTarget.position.copy(yt)}getSocket(e){return e!=="hand_R"?null:this.vrm.humanoid?.getNormalizedBoneNode("rightHand")??null}get gaitPhase(){return this.phase}getBone(e){return this.bones.get(e)??null}setTint(e){for(const[n,i]of this.baseColours)n.color?.copy(i).lerp(e,.14)}dispose(){oe.deepDispose(this.vrm.scene)}rotate(e,n,i,r){const o=this.bones.get(e),s=this.rest.get(e);!o||!s||(Ge.set(n,i,r,"XYZ"),xt.setFromEuler(Ge),o.quaternion.copy(s).multiply(xt))}}export{Ci as VrmCharacter};
//# sourceMappingURL=VrmCharacter-ZS3X1FMk.js.map
