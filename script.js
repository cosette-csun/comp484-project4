// GAME VARIABLES

let map;
let currentQuestion = 0;
let score = 0;
let seconds = 0;
let timerInterval;
let gameOver = false;
let answerLocked = false;
let overlays = [];
let nextQuestionTimeout;

// ==========================================
// CAMPUS LOCATIONS
// ==========================================

// Each location has rectangular boundaries.
// North and south represent latitude.
// East and west represent longitude.

const locations = [
    {
        name: "Black House",
        bounds: {
            north: 34.24425698250501,
            south: 34.24411507916774,
            east: -118.53340311458079,
            west: -118.53357477595775
        }
    },
    {
        name: "University Library",
        bounds: {
            north: 34.24035455355825,
            south: 34.239840128973746,
            east: -118.52872105026246,
            west: -118.52994413757325
        }
    },
    {
        name: "Student Recreation Center",
        bounds: {
            north: 34.24060289533598,
            south: 34.239485351566636,
            east: -118.52466555023194,
            west: -118.52507324600221
        }
    },
    {
        name: "Jacaranda Hall",
        bounds: {
            north: 34.2420929306169,
            south: 34.241117315259245,
            east: -118.52788420104982,
            west: -118.52940769577027
        }
    },
    {
        name: "The Soraya",
        bounds: {
            north: 34.236271000176274,
            south: 34.2359162077282,
            east: -118.52760525131227,
            west: -118.5286566772461
        }
    }
];

// ==========================================
// GOOGLE MAPS INITIALIZATION
// ==========================================

function initMap() {

    const csun = {
        lat: 34.2400,
        lng: -118.5290
    };

    map = new google.maps.Map(
        document.getElementById("map"),
        {
            center: csun,
            zoom: 16,
            mapTypeId: "satellite",

            // Prevent users from moving or zooming.
            gestureHandling: "none",
            draggable: false,
            disableDoubleClickZoom: true,
            scrollwheel: false,
            keyboardShortcuts: false,
            disableDefaultUI: true,
            zoomControl: false,
            streetViewControl: false,
            fullscreenControl: false,
            mapTypeControl: false,
            clickableIcons: false
        }
    );

    // Check the player's answer on double-click.
    map.addListener("dblclick", checkAnswer);

    // Keep all five locations visible.
    fitCampus();

    // Adjust the map when its container resizes.
    const mapObserver = new ResizeObserver(fitCampus);
    mapObserver.observe(document.getElementById("map"));

    // Connect the restart button.
    document.getElementById("restart-btn")
        .addEventListener("click", restartQuiz);

    restartQuiz();
}

// ==========================================
// PRESENTATION TOPIC 2: RESPONSIVE DESIGN
// ==========================================

// Automatically fit the campus inside the map.
// Players still cannot manually pan or zoom.

function fitCampus() {

    const campusBounds = new google.maps.LatLngBounds();

    locations.forEach(function(location) {

        campusBounds.extend({
            lat: location.bounds.north,
            lng: location.bounds.east
        });

        campusBounds.extend({
            lat: location.bounds.south,
            lng: location.bounds.west
        });
    });

    map.fitBounds(campusBounds, 30);
}

// ==========================================
// DISPLAY CURRENT QUESTION
// ==========================================

function displayQuestion() {

    document.getElementById("progress").textContent =
        `Question ${currentQuestion + 1} of ${locations.length}`;

    document.getElementById("question").textContent =
        `Where is the ${locations[currentQuestion].name}?`;
}

// ==========================================
// CHECK PLAYER ANSWER
// ==========================================

function checkAnswer(event) {

    // Prevent extra answers between questions.
    if (gameOver || answerLocked) {
        return;
    }

    answerLocked = true;

    const location = locations[currentQuestion];

    const bounds = new google.maps.LatLngBounds(
        {
            lat: location.bounds.south,
            lng: location.bounds.west
        },
        {
            lat: location.bounds.north,
            lng: location.bounds.east
        }
    );

    // Check whether the clicked point is inside
    // the correct building's boundaries.
    const isCorrect = bounds.contains(event.latLng);

    if (isCorrect) {
        score++;
    }

    updateScore();
    showOverlay(location, isCorrect);
    showFeedback(location, isCorrect);
    addAnswerHistory(location, isCorrect);

    // Give the player time to read the feedback.
    nextQuestionTimeout = setTimeout(function() {

        currentQuestion++;

        if (currentQuestion >= locations.length) {
            finishQuiz();
        } else {
            displayQuestion();
            clearFeedback();
            answerLocked = false;
        }

    }, 1500);
}

// ==========================================
// MAP OVERLAYS
// ==========================================

// Green represents a correct answer.
// Red represents an incorrect answer.

function showOverlay(location, isCorrect) {

    const color = isCorrect ? "#39855B" : "#CE1126";

    const rectangle = new google.maps.Rectangle({
        map: map,
        bounds: location.bounds,
        strokeColor: color,
        strokeOpacity: 1,
        strokeWeight: 3,
        fillColor: color,
        fillOpacity: 0.45,
        clickable: false
    });

    // Store overlays so they can be removed
    // when the player restarts the quiz.
    overlays.push(rectangle);
}

// ==========================================
// PRESENTATION TOPIC 4: ANIMATION EFFECTS
// ==========================================

// CSS classes activate the pulse or shake
// animation depending on the player's answer.

function showFeedback(location, isCorrect) {

    const feedback = document.getElementById("feedback");

    feedback.className = "";

    // Restart the CSS animation.
    void feedback.offsetWidth;

    if (isCorrect) {

        feedback.textContent =
            `Correct! You found ${location.name}.`;

        feedback.classList.add("correct");

    } else {

        feedback.textContent =
            `Incorrect! The correct location is highlighted in red.`;

        feedback.classList.add("incorrect");
    }
}

function clearFeedback() {

    const feedback = document.getElementById("feedback");

    feedback.textContent = "";
    feedback.className = "";
}

// ==========================================
// ANSWER HISTORY
// ==========================================

function addAnswerHistory(location, isCorrect) {

    const history = document.getElementById("answer-history");
    const item = document.createElement("li");

    item.textContent =
        `${isCorrect ? "✓" : "✗"} ${location.name}`;

    item.className =
        isCorrect ? "correct" : "incorrect";

    history.appendChild(item);
}

// ==========================================
// SCORE
// ==========================================

function updateScore() {

    document.getElementById("score").textContent =
        `${score} / ${locations.length}`;
}

// ==========================================
// PRESENTATION TOPIC 3: HIGH SCORE
// ==========================================

// localStorage saves the player's highest score
// even after refreshing or closing the website.

function updateHighScore() {

    let highScore =
        Number(localStorage.getItem("csunHighScore")) || 0;

    if (score > highScore) {

        highScore = score;

        localStorage.setItem(
            "csunHighScore",
            highScore
        );
    }

    document.getElementById("high-score").textContent =
        `${highScore} / ${locations.length}`;
}

// ==========================================
// GAME TIMER
// ==========================================

function startTimer() {

    clearInterval(timerInterval);

    timerInterval = setInterval(function() {

        seconds++;
        updateTimer();

    }, 1000);
}

function updateTimer() {

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    document.getElementById("timer").textContent =
        `${String(minutes).padStart(2, "0")}:` +
        `${String(remainingSeconds).padStart(2, "0")}`;
}

// ==========================================
// FINAL RESULTS
// ==========================================

function finishQuiz() {

    gameOver = true;

    clearInterval(timerInterval);
    clearFeedback();
    updateHighScore();

    document.getElementById("progress").textContent =
        "Quiz Complete";

    document.getElementById("question").textContent =
        "Great job exploring CSUN!";

    const percentage =
        Math.round((score / locations.length) * 100);

    document.getElementById("results").textContent =
        `Final Score: ${score}/${locations.length} (${percentage}%)`;

    document.getElementById("restart-btn").textContent =
        "Play Again";
}

// ==========================================
// RESTART QUIZ
// ==========================================

function restartQuiz() {

    clearInterval(timerInterval);
    clearTimeout(nextQuestionTimeout);

    currentQuestion = 0;
    score = 0;
    seconds = 0;
    gameOver = false;
    answerLocked = false;

    // Remove previous map overlays.
    overlays.forEach(function(overlay) {
        overlay.setMap(null);
    });

    overlays = [];

    document.getElementById("answer-history").innerHTML = "";
    document.getElementById("results").textContent = "";

    document.getElementById("restart-btn").textContent =
        "Restart Quiz";

    clearFeedback();
    updateScore();
    updateHighScore();
    updateTimer();
    displayQuestion();
    startTimer();
}

// Make initialization available to Google Maps.
window.initMap = initMap;
