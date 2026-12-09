let video;
let faceMesh;
let classifier;

let faces = [];
let label = "Loading models...";
let confidence = "";

function setup() {
  const canvas = createCanvas(640, 480);
  canvas.parent("camera-preview");

  // 1. Request the front-facing camera explicitly
  let constraints = {
    video: {
      facingMode: "user", // Forces front-facing webcam
      width: 640,
      height: 480
    },
    audio: false
  };

  video = createCapture(constraints, () => {
    console.log("Webcam ready!");
  });
  video.size(640, 480);
  video.hide(); // Hides the duplicate raw HTML video element below the canvas

  loadModels();
}

function loadModels() {
  loadFaceMesh();
}

async function loadFaceMesh() {
  try {
    faceMesh = await ml5.faceMesh({ maxFaces: 1, flipped: false });
    await faceMesh.ready;
    faceMesh.detectStart(video, gotFaces);
  } catch (error) {
    console.error("Face tracking failed to initialize:", error);
  }

  loadClassifier();
}

async function loadClassifier() {
  try {
    classifier = await ml5.imageClassifier("MobileNet");
    classifier.classifyStart(video, gotClassification);
  } catch (error) {
    console.error("Object classifier failed to initialize:", error);
    label = "Classifier unavailable";
  }
}

function draw() {
  background(30);

  // Draw the mirrored webcam feed so it acts like a normal mirror
  push();
  translate(width, 0);
  scale(-1, 1);
  image(video, 0, 0, width, height);
  pop();

  // Mirror and scale FaceMesh keypoints to match the displayed video.
  const videoWidth = video.elt.videoWidth || width;
  const videoHeight = video.elt.videoHeight || height;
  for (let i = 0; i < faces.length; i++) {
    let face = faces[i];
    for (let j = 0; j < face.keypoints.length; j++) {
      let keypoint = face.keypoints[j];
      let phase = millis() / 300 + j * 0.25;
      let x = width - (keypoint.x * width) / videoWidth;
      let y = (keypoint.y * height) / videoHeight;
      fill(0, 255, 0);
      noStroke();
      circle(x + cos(phase) * 1.5, y + sin(phase) * 1.5, 3);
    }
  }

  // Draw classification banner at the bottom
  fill(0, 0, 0, 180);
  noStroke();
  rect(0, height - 50, width, 50);

  fill(255);
  textSize(20);
  textAlign(LEFT, CENTER);
  text(`Object: ${label} ${confidence}`, 16, height - 25);
}

function gotFaces(results) {
  faces = results;
}

function gotClassification(results) {
  if (results && results.length > 0) {
    label = results[0].label;
    confidence = `(${(results[0].confidence * 100).toFixed(1)}%)`;
  }
}
