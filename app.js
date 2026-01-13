const video = document.getElementById("video");
const trackerBox = document.getElementById("trackerBox");
const accuracyText = document.getElementById("accuracyText");
const warning = document.getElementById("warning");
const alarm = document.getElementById("alarm");

let alarmActive = false;
const faceMesh = new FaceMesh({
  locateFile: file =>
    `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
});

faceMesh.setOptions({
  maxNumFaces: 1,
  refineLandmarks: true,
  minDetectionConfidence: 0.75,
  minTrackingConfidence: 0.75
});

faceMesh.onResults(onResults);

// camera
const camera = new Camera(video, {
  onFrame: async () => {
    await faceMesh.send({ image: video });
  },
  width: 520,
  height: 390
});

camera.start();

function onResults(results) {
  if (!results.multiFaceLandmarks.length) {
    triggerInstantAlert("FACE LOST");
    return;
  }

  const lm = results.multiFaceLandmarks[0];
  const leftEyeOuter = lm[33];
  const leftEyeInner = lm[133];
  const rightEyeOuter = lm[263];
  const leftIris = lm[468];
  if (
    leftIris.x < 0 || leftIris.x > 1 ||
    leftIris.y < 0 || leftIris.y > 1
  ) {
    triggerInstantAlert("EYES OUT OF FRAME");
    return;
  }

  const gazeRatio =
    (leftIris.x - leftEyeOuter.x) /
    (leftEyeInner.x - leftEyeOuter.x);

  if (gazeRatio < 0.42 || gazeRatio > 0.58) {
    triggerInstantAlert("GAZE DEVIATION");
    return;
  }

  const eyeWidth = Math.abs(leftEyeInner.x - leftEyeOuter.x);
  if (eyeWidth < 0.018) {
    triggerInstantAlert("EYE VISIBILITY LOST");
    return;
  }

  drawTrackerBox(lm);
  clearAlert();
}

function drawTrackerBox(lm) {
  const left = lm[33];
  const right = lm[263];
  const top = lm[10];
  const bottom = lm[152];

  trackerBox.style.display = "block";
  trackerBox.style.left = `${left.x * video.offsetWidth - 20}px`;
  trackerBox.style.top = `${top.y * video.offsetHeight - 15}px`;
  trackerBox.style.width = `${(right.x - left.x) * video.offsetWidth + 40}px`;
  trackerBox.style.height = `${(bottom.y - top.y) * video.offsetHeight + 30}px`;

  accuracyText.innerText = "Eye Contact: ACTIVE";
}

function triggerInstantAlert(reason) {
  trackerBox.style.display = "none";
  accuracyText.innerText = "Eye Contact: LOST";

  warning.style.display = "block";

  if (!alarmActive) {
    alarm.play();
    alarmActive = true;
  }
}

function clearAlert() {
  warning.style.display = "none";
  accuracyText.innerText = "Eye Contact: ACTIVE";

  if (alarmActive) {
    alarm.pause();
    alarm.currentTime = 0;
    alarmActive = false;
  }
}

