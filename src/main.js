const status = (message) => {
  const label = document.getElementById("loadMessage");
  if (label) label.textContent = message;
};

async function bootCinematicEngine() {
  status("Loading the 3D scene engine");
  if (!("DecompressionStream" in window)) {
    throw new Error("This browser does not support compressed module loading. Please use a current version of Chrome or Samsung Internet.");
  }

  const [bundleResponse, repairResponse] = await Promise.all([
    fetch(new URL("./main.bundle.gz.b64", import.meta.url)),
    fetch(new URL("./bundle-segment-08.b64", import.meta.url))
  ]);
  if (!bundleResponse.ok) throw new Error(`Could not load the 3D scene bundle (${bundleResponse.status}).`);
  if (!repairResponse.ok) throw new Error(`Could not load the scene integrity segment (${repairResponse.status}).`);

  const encoded = (await bundleResponse.text()).trim();
  const repair = (await repairResponse.text()).trim();
  if (encoded.length !== 20176 || repair.length !== 1500) {
    throw new Error("The 3D scene bundle did not pass its length check.");
  }

  // Correct the one repaired upload segment before decompression.
  const verifiedBundle = encoded.slice(0, 12000) + repair + encoded.slice(13500);
  let checksum = 2166136261;
  for (let i = 0; i < verifiedBundle.length; i++) {
    checksum = Math.imul(checksum ^ verifiedBundle.charCodeAt(i), 16777619) >>> 0;
  }
  if (checksum !== 1752861968) throw new Error("The 3D scene bundle failed its integrity check.");

  const binary = atob(verifiedBundle);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  status("Building the cinematic worlds");

  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  let source = await new Response(stream).text();
  if (!source.startsWith("import * as THREE")) throw new Error("The 3D scene bundle could not be verified.");

  // Draw the red-eye layer over the finished monochrome frame without clearing it.
  const oldEyePass = `    renderer.clearDepth();
    camera.layers.set(1);
    renderer.render(scene, camera);
    camera.layers.set(0);`;
  const safeEyePass = `    renderer.clearDepth();
    const previousBackground = scene.background;
    const previousAutoClear = renderer.autoClear;
    scene.background = null;
    renderer.autoClear = false;
    camera.layers.set(1);
    renderer.render(scene, camera);
    camera.layers.set(0);
    renderer.autoClear = previousAutoClear;
    scene.background = previousBackground;`;
  if (!source.includes(oldEyePass)) throw new Error("The cinematic eye-overlay pass failed its source check.");
  source = source.replace(oldEyePass, safeEyePass);

  const moduleUrl = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
  try {
    await import(moduleUrl);
  } finally {
    URL.revokeObjectURL(moduleUrl);
  }
}

bootCinematicEngine().catch((error) => {
  console.error("The Two-Bodied King engine failed to start:", error);
  const panel = document.getElementById("errorPanel");
  const message = document.getElementById("errorMessage");
  const loading = document.getElementById("loading");
  if (panel) panel.hidden = false;
  if (message) message.textContent = `${error.message || error}. Reload the page after checking your connection and browser WebGL support.`;
  if (loading) loading.classList.add("done");
});
