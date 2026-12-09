let resultsVideo;
let faceMesh;
let detectedFaces = [];
const foreheadScore = localStorage.getItem("gaytattooResult") || "";

function setup() {
  const canvas = createCanvas(640, 480);
  canvas.parent("camera-preview");

  resultsVideo = createCapture({
    video: {
      facingMode: "user",
      width: 640,
      height: 480
    },
    audio: false
  });
  resultsVideo.size(640, 480);
  resultsVideo.hide();

  loadFaceMesh();
}

async function loadFaceMesh() {
  try {
    faceMesh = await ml5.faceMesh({ maxFaces: 1, flipped: false });
    await faceMesh.ready;
    faceMesh.detectStart(resultsVideo, (faces) => {
      detectedFaces = faces;
    });
  } catch (error) {
    console.error("Face tracking failed to initialize:", error);
  }
}

function draw() {
  background(30);
  if (!resultsVideo || resultsVideo.elt.readyState < 2) return;

  push();
  translate(width, 0);
  scale(-1, 1);
  image(resultsVideo, 0, 0, width, height);
  pop();

  const face = detectedFaces[0];
  if (!face || !foreheadScore || !face.box) return;

  const videoWidth = resultsVideo.elt.videoWidth || width;
  const videoHeight = resultsVideo.elt.videoHeight || height;
  const faceWidth = (face.box.xMax - face.box.xMin) * width / videoWidth;
  const foreheadX = width - ((face.box.xMin + face.box.xMax) * width) / (2 * videoWidth);
  const foreheadY = (face.box.yMin + (face.box.yMax - face.box.yMin) * 0.1) * height / videoHeight;

  push();
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textFont("sans-serif");
  const textScale = Math.min(1, (faceWidth * 0.85) / textWidth(foreheadScore));
  textSize(28 * textScale);
  noStroke();
  fill(0);
  text(foreheadScore, foreheadX, foreheadY);
  pop();
}