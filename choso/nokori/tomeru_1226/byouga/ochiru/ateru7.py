# three.module.js に、組み上がっていない式の物を飛ばす口を足す。使い方：ateru7.py <vendor の場所> <js の場所>
import sys
p=sys.argv[1]+'/three.module.js'; s=open(p,encoding='utf8').read()
a="			const program = setProgram( camera, scene, geometry, material, object );\n"; assert s.count(a)==1
s=s.replace(a,a+"\n			if ( program === null ) return; // choso: the program is still compiling, skip this draw\n")
a="			let refreshProgram = false;\n			let refreshMaterial = false;\n			let refreshLights = false;\n"; assert s.count(a)==1
s=s.replace(a,"""			// choso: while playing, never wait for a compile. Skip the object until its program is ready (at most 6 s)
			if ( _this.matazu === true && program.isReady() === false ) {

				program.matiT ??= performance.now();
				if ( performance.now() - program.matiT < 6000 ) return null;

			}

"""+a)
open(p,'w',encoding='utf8').write(s)
p=sys.argv[2]+'/engine.js'; s=open(p,encoding='utf8').read()
a="r.setRenderTarget(this.rt); r.render(this.scene, c); this.scene.matrixWorldAutoUpdate = true;"; assert s.count(a)==1
s=s.replace(a,"r.setRenderTarget(this.rt); r.matazu = this.hold > 0; /* 遊んでいる間は、式の組み上がりを待って画を止めない。間に合わない物は、組み上がるまで描かずに飛ばす（vendor/three.module.js に足した口） */ r.render(this.scene, c); r.matazu = false; this.scene.matrixWorldAutoUpdate = true;")
open(p,'w',encoding='utf8').write(s)
