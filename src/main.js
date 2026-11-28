const status = (message) => {
  const label = document.getElementById("loadMessage");
  if (label) label.textContent = message;
};

async function bootCinematicEngine() {
  status("Loading the 3D scene engine");
  if (!("DecompressionStream" in window)) {
    throw new Error("This browser does not support compressed module loading. Please use a current version of Chrome or Samsung Internet.");
  }

  const response = await fetch(new URL("./main.bundle.gz.b64", import.meta.url));
  if (!response.ok) throw new Error(`Could not load the 3D scene bundle (${response.status}).`);

  const encoded = (await response.text()).trim();
  if (!encoded) throw new Error("The 3D scene bundle is empty.");
  const binary = atob(encoded);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  status("Building the cinematic worlds");

  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  const source = await new Response(stream).text();
  if (!source.startsWith("import * as THREE")) throw new Error("The 3D scene bundle could not be verified.");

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
