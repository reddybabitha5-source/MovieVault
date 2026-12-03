
 // =====================================
 // 0. CUSTOM MOVIEVAULT POPUP
 // =====================================

function showPopup(message, isConfirm = false) {
    return new Promise(function(resolve) {

        let overlay = document.createElement("div");

        overlay.style.cssText = `
            position: fixed;
            inset: 0;
            background: rgba(10, 25, 50, 0.65);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 9999;
        `;

        let box = document.createElement("div");

        box.style.cssText = `
            background: #f7f5ed;
            color: #183b66;
            padding: 30px;
            width: 320px;
            max-width: 90%;
            border-radius: 15px;
            text-align: center;
            box-shadow: 0 10px 30px rgba(0,0,0,0.3);
            font-family: Segoe UI, Arial, sans-serif;
        `;

        let title = document.createElement("h3");
        title.textContent = "🎬 MovieVault";
        title.style.marginBottom = "15px";

        let text = document.createElement("p");
        text.textContent = message;
        text.style.marginBottom = "20px";

        function createButton(label) {
            let button = document.createElement("button");
            button.textContent = label;

            button.style.cssText = `
                background: #183b66;
                color: white;
                border: none;
                padding: 10px 22px;
                margin: 5px;
                border-radius: 8px;
                cursor: pointer;
                font-size: 14px;
            `;

            return button;
        }

        box.appendChild(title);
        box.appendChild(text);

        if (isConfirm) {
            let yesButton = createButton("Yes");
            let noButton = createButton("Cancel");

            yesButton.onclick = function() {
                overlay.remove();
                resolve(true);
            };

            noButton.onclick = function() {
                overlay.remove();
                resolve(false);
            };

            box.appendChild(yesButton);
            box.appendChild(noButton);

        } else {
            let okButton = createButton("OK");
            let cancelButton = createButton("Cancel");

            okButton.onclick = function() {
                overlay.remove();
                resolve(true);
            };

            cancelButton.onclick = function() {
                overlay.remove();
                resolve(false);
            };

            box.appendChild(okButton);
            box.appendChild(cancelButton);
        }

        overlay.appendChild(box);
        document.body.appendChild(overlay);
    });
}


// =====================================
// FORMAT DATE
// =====================================

function formatDate(date) {
    if (!date) return "";

    const d = new Date(date);

    return d.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC"
    });
}


// =====================================
// 1. FLASK BACKEND URLS
// =====================================

const API_BASE_URL = "https://movievault-backend-rf2y.onrender.com";

const API_URL = `${API_BASE_URL}/movies`;
const THEATRE_API_URL = `${API_BASE_URL}/theatre`;

const TOKEN = localStorage.getItem("access_token");

const AUTH_HEADERS = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${TOKEN}`
};

let movies = [];
let theatreMovies = [];


// =====================================
// 2. LOAD MOVIES FROM MYSQL
// =====================================

async function loadMovies() {
    try {
        const response = await fetch(API_URL, {
            method: "GET",
            headers: AUTH_HEADERS
        });

        if (!response.ok) {
            throw new Error("Failed to load movies");
        }

        movies = await response.json();

        displayMovies();

    } catch (error) {
        console.error("Error:", error);
        showPopup("Unable to connect to backend. Please check Flask server.");
    }
}


// =====================================
// 3. ADD NEW MOVIE
// =====================================

async function addMovie() {
    let movieName = document.getElementById("movieName").value.trim();
    let genre = document.getElementById("genre").value;

    if (movieName === "") {
        await showPopup("Please enter a movie name!");
        return;
    }

    if (genre === "") {
        await showPopup("Please select a genre!");
        return;
    }

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: AUTH_HEADERS,
            body: JSON.stringify({
                name: movieName,
                genre: genre
            })
        });

        const result = await response.json();

        if (!response.ok) {
            await showPopup(result.error || "Unable to add movie");
            return;
        }

        await showPopup("Movie added successfully!");

        document.getElementById("movieName").value = "";
        document.getElementById("genre").value = "";

        await loadMovies();

    } catch (error) {
        console.error("Error:", error);
        await showPopup("Unable to add movie. Check backend connection.");
    }
}


// =====================================
// 4. DISPLAY MOVIES
// =====================================

function displayMovies() {
    let pendingList = document.getElementById("pendingList");
    let completedList = document.getElementById("completedList");

    pendingList.innerHTML = "";
    completedList.innerHTML = "";

    let pendingMovies = movies.filter(function(movie) {
        return movie.status === "pending";
    });

    let completedMovies = movies.filter(function(movie) {
        return movie.status === "completed";
    });

    // Pending Movies

    pendingMovies.forEach(function(movie, index) {
        let li = document.createElement("li");

        li.dataset.name = movie.name.toLowerCase();
        li.dataset.genre = movie.genre.toLowerCase();

        li.appendChild(document.createTextNode(
            (index + 1) + ". " + movie.name + " (" + movie.genre + ") "
        ));

        let completeButton = document.createElement("button");
        completeButton.textContent = "Completed";

        completeButton.onclick = function() {
            completeMovie(movie.id);
        };

        li.appendChild(completeButton);

        let deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";

        deleteButton.onclick = function() {
            deleteMovie(movie.id);
        };

        li.appendChild(deleteButton);

        pendingList.appendChild(li);
    });

    // Completed Movies

    completedMovies.forEach(function(movie, index) {
        let li = document.createElement("li");

        li.dataset.name = movie.name.toLowerCase();
        li.dataset.genre = movie.genre.toLowerCase();

        li.appendChild(document.createTextNode(
            (index + 1) + ". " + movie.name + " (" + movie.genre + ") "
        ));

        let deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";

        deleteButton.onclick = function() {
            deleteMovie(movie.id);
        };

        li.appendChild(deleteButton);

        completedList.appendChild(li);
    });

    updateCounts();
    applyFilters();
}


// =====================================
// 5. MARK MOVIE AS COMPLETED
// =====================================

async function completeMovie(id) {
    try {
        const response = await fetch(API_URL + "/" + id, {
            method: "PUT",
            headers: AUTH_HEADERS
        });

        const result = await response.json();

        if (!response.ok) {
            await showPopup(result.error || "Unable to update movie");
            return;
        }

        await showPopup("Movie marked as completed!");

        await loadMovies();

    } catch (error) {
        console.error("Error:", error);
        await showPopup("Unable to update movie.");
    }
}


// =====================================
// 6. DELETE MOVIE
// =====================================

async function deleteMovie(id) {
    let confirmDelete = await showPopup(
        "Are you sure you want to delete this movie?",
        true
    );

    if (!confirmDelete) {
        return;
    }

    try {
        const response = await fetch(API_URL + "/" + id, {
            method: "DELETE",
            headers: AUTH_HEADERS
        });

        const result = await response.json();

        if (!response.ok) {
            await showPopup(result.error || "Unable to delete movie");
            return;
        }

        await showPopup("Movie deleted successfully!");

        await loadMovies();

    } catch (error) {
        console.error("Error:", error);
        await showPopup("Unable to delete movie.");
    }
}


// =====================================
// 7. UPDATE MOVIE COUNTS
// =====================================

function updateCounts() {
    let pendingCount = movies.filter(function(movie) {
        return movie.status === "pending";
    }).length;

    let completedCount = movies.filter(function(movie) {
        return movie.status === "completed";
    }).length;

    document.getElementById("pendingCount").innerText = pendingCount;
    document.getElementById("completedCount").innerText = completedCount;
}


// =====================================
// 8. SEARCH MOVIES BY NAME
// =====================================

function searchMovies() {
    applyFilters();
}


// =====================================
// 9. FILTER MOVIES BY GENRE
// =====================================

function filterByGenre() {
    applyFilters();
}


// =====================================
// 10. SEARCH AND GENRE FILTER
// =====================================

function applyFilters() {

    let searchValue = document.getElementById("searchMovie")
        .value.toLowerCase().trim();

    let selectedGenre = document.getElementById("genreFilter")
        .value.toLowerCase();

    let allMovies = document.querySelectorAll(
        "#pendingList li, #completedList li"
    );

    let found = 0;

    allMovies.forEach(function(movieElement) {

        let movieName = movieElement.dataset.name.toLowerCase();
        let movieGenre = movieElement.dataset.genre.toLowerCase();

        let nameMatch = searchValue === "" ||
            movieName.includes(searchValue);

        let genreMatch = selectedGenre === "all" ||
            movieGenre === selectedGenre;

        if (nameMatch && genreMatch) {
            movieElement.style.display = "";
            found++;
        } else {
            movieElement.style.display = "none";
        }
    });

    let noResults = document.getElementById("noResults");

    if (searchValue !== "" && found === 0) {
        noResults.style.display = "block";
        noResults.textContent = "Result Not Found";
    } else {
        noResults.style.display = "none";
    }
}


// =====================================
// 11. ADD THEATRE MOVIE
// =====================================

async function addTheatreMovie() {
    let movieName = document.getElementById("theatreMovieName")
        .value.trim();

    let plannedDate = document.getElementById("plannedDate").value;

    if (movieName === "") {
        await showPopup("Please enter a movie name!");
        return;
    }

    if (plannedDate === "") {
        await showPopup("Please select a date!");
        return;
    }

    try {
        const response = await fetch(THEATRE_API_URL, {
            method: "POST",
            headers: AUTH_HEADERS,
            body: JSON.stringify({
                movie_name: movieName,
                planned_date: plannedDate
            })
        });

        const result = await response.json();

        if (!response.ok) {
            await showPopup(result.error || "Unable to add theatre movie");
            return;
        }

        await showPopup("Movie added to Theatre list!");

        document.getElementById("theatreMovieName").value = "";
        document.getElementById("plannedDate").value = "";

        await loadTheatreMovies();

    } catch (error) {
        console.error("Error:", error);
        await showPopup("Unable to add Theatre movie. Check backend connection.");
    }
}


// =====================================
// 12. LOAD THEATRE MOVIES FROM MYSQL
// =====================================

async function loadTheatreMovies() {
    try {
        const response = await fetch(THEATRE_API_URL, {
            method: "GET",
            headers: AUTH_HEADERS
        });

        if (!response.ok) {
            throw new Error("Failed to load Theatre movies");
        }

        theatreMovies = await response.json();

        displayTheatreMovies();

    } catch (error) {
        console.error("Theatre Error:", error);
        await showPopup("Unable to load Theatre movies.");
    }
}


// =====================================
// 13. DISPLAY THEATRE MOVIES
// =====================================

function displayTheatreMovies() {

    let theatreList = document.getElementById("theatreList");
    let missedTheatreList = document.getElementById("missedTheatreList");
    let watchedTheatreList = document.getElementById("watchedTheatreList");

    theatreList.innerHTML = "";
    missedTheatreList.innerHTML = "";
    watchedTheatreList.innerHTML = "";

    // Planned Theatre Movies

    let plannedMovies = theatreMovies.filter(function(movie) {
        return movie.status === "planned";
    });

    plannedMovies.forEach(function(movie, index) {

        let li = document.createElement("li");

        li.appendChild(document.createTextNode(
            (index + 1) + ". " + movie.movie_name +
            " | Date: " + formatDate(movie.planned_date)
        ));

        let wentButton = document.createElement("button");
        wentButton.textContent = "I Went";

        wentButton.onclick = function() {
            theatreMovieAction(movie.id, "went");
        };

        li.appendChild(wentButton);

        let didntGoButton = document.createElement("button");
        didntGoButton.textContent = "I Didn't Go";

        didntGoButton.onclick = function() {
            theatreMovieAction(movie.id, "didnt_go");
        };

        li.appendChild(didntGoButton);

        let deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";

        deleteButton.onclick = function() {
            deleteTheatreMovie(movie.id);
        };

        li.appendChild(deleteButton);

        theatreList.appendChild(li);
    });

    // Watched in Theatre

    let watchedMovies = theatreMovies.filter(function(movie) {
        return movie.status === "went";
    });

    watchedMovies.forEach(function(movie, index) {

        let li = document.createElement("li");

        li.appendChild(document.createTextNode(
            (index + 1) + ". " + movie.movie_name +
            " | Date: " + formatDate(movie.planned_date) +
            " | Watched in Theatre"
        ));

        let deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";

        deleteButton.onclick = function() {
            deleteTheatreMovie(movie.id);
        };

        li.appendChild(deleteButton);

        watchedTheatreList.appendChild(li);
    });

    // Theatre Missed Movies

    let missedMovies = theatreMovies.filter(function(movie) {
        return movie.status === "didnt_go";
    });

    missedMovies.forEach(function(movie, index) {

        let li = document.createElement("li");

        li.appendChild(document.createTextNode(
            (index + 1) + ". " + movie.movie_name +
            " | Date: " + formatDate(movie.planned_date) +
            " | Missed"
        ));

        let deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";

        deleteButton.onclick = function() {
            deleteTheatreMovie(movie.id);
        };

        li.appendChild(deleteButton);

        missedTheatreList.appendChild(li);
    });
}


// =====================================
// 14. THEATRE MOVIE ACTION
// =====================================

async function theatreMovieAction(id, action) {
    try {
        const response = await fetch(
            THEATRE_API_URL + "/" + id + "/" + action,
            {
                method: "PUT",
                headers: AUTH_HEADERS
            }
        );

        const result = await response.json();

        if (!response.ok) {
            await showPopup(result.error || "Unable to update Theatre movie");
            return;
        }

        if (action === "went") {
            await showPopup("Movie added to Watched in Theatre!");
        } else {
            await showPopup("Movie added to Theatre Missed Movies!");
        }

        await loadTheatreMovies();

    } catch (error) {
        console.error("Error:", error);
        await showPopup("Unable to update Theatre movie.");
    }
}


// =====================================
// 15. DELETE THEATRE MOVIE
// =====================================

async function deleteTheatreMovie(id) {
    let confirmDelete = await showPopup(
        "Are you sure you want to delete this Theatre movie?",
        true
    );

    if (!confirmDelete) {
        return;
    }

    try {
        const response = await fetch(
            THEATRE_API_URL + "/" + id,
            {
                method: "DELETE",
                headers: AUTH_HEADERS
            }
        );

        const result = await response.json();

        if (!response.ok) {
            await showPopup(result.error || "Unable to delete Theatre movie");
            return;
        }

        await showPopup("Theatre movie deleted successfully!");

        await loadTheatreMovies();

    } catch (error) {
        console.error("Error:", error);
        await showPopup("Unable to delete Theatre movie.");
    }
}


// =====================================
// 16. LOAD DATA WHEN PAGE OPENS
// =====================================

loadMovies();
loadTheatreMovies();
