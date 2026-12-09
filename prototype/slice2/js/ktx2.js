// ktx2.js：KTX2 の読み手を 1 つだけ作って、街の絵（main.js）と人物の絵（native.js）で共有する（docs/121 A-15）。
//   前は読み手が 3 つ（街・主人公・相手）あり、それぞれが変換器（basis_transcoder.wasm 515kB と .js）を別に読んでいた（初回の読み込みで約 1MB の重複）。
//   three の KTX2Loader も、読み手が複数あると警告する（作業者と wasm が読み手ごとにできる）。作業者の数は最初に作った側が決める（街＝main.js）。
let P = null;
export function ktx2(renderer, workers = 2) {
  if (P) return P;
  P = import('three/addons/loaders/KTX2Loader.js').then(({ KTX2Loader }) => {
    const kl = new KTX2Loader().setTranscoderPath('vendor/three@0.187.0/examples/jsm/libs/basis/'); kl.setWorkerLimit(workers); kl.detectSupport(renderer);
    const Q = window.RIDE && window.RIDE.query; if (Q && Q.get('ktx') === 'astc') kl.workerConfig.astcSupported = renderer.extensions.has('WEBGL_compressed_texture_astc');   // 検証用：Linux では three が ASTC を切る。iPhone と同じ ASTC の道を headless で通す
    return kl; });
  return P;
}
