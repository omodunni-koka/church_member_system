// ========================================
// TEMMS - ADMIN.JS
// RCCG Trinity Excellence Admin Dashboard
// ========================================

import { db, auth } from "./firebase.js";

import {
    collection,
    getDocs,
    deleteDoc,
    doc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import {
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";


// ========================================
// ADMIN UID
// ========================================

const ADMIN_UID = "NB4BYGu3RHhk6iKxFt1UCPyxd5v1";


// ========================================
// HTML ELEMENTS
// ========================================

const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");

const loginForm = document.getElementById("loginForm");
const adminEmail = document.getElementById("adminEmail");
const adminPassword = document.getElementById("adminPassword");
const loginBtn = document.getElementById("loginBtn");
const loginError = document.getElementById("loginError");

const logoutBtn = document.getElementById("logoutBtn");

const memberTable = document.getElementById("memberTable");
const totalMembers = document.getElementById("totalMembers");
const search = document.getElementById("search");

let members = [];


// ========================================
// SHOW LOGIN
// ========================================

function showLogin() {

    loginSection.style.display = "block";
    dashboardSection.style.display = "none";

}


// ========================================
// SHOW DASHBOARD
// ========================================

function showDashboard() {

    loginSection.style.display = "none";
    dashboardSection.style.display = "block";

}


// ========================================
// ADMIN LOGIN
// ========================================

loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    loginError.textContent = "";

    loginBtn.disabled = true;
    loginBtn.textContent = "Logging in...";

    const email = adminEmail.value.trim();
    const password = adminPassword.value;

    try {

        const userCredential = await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

        // Check whether the account is the authorised administrator

        if (userCredential.user.uid !== ADMIN_UID) {

            await signOut(auth);

            throw new Error(
                "You are not authorised to access this dashboard."
            );

        }

        loginForm.reset();

    }

    catch (error) {

        console.error("Login error:", error);

        loginError.textContent =
            error.code === "auth/invalid-credential"
                ? "Incorrect email or password."
                : error.message;

    }

    finally {

        loginBtn.disabled = false;
        loginBtn.textContent = "Login";

    }

});


// ========================================
// AUTHENTICATION STATE
// ========================================

onAuthStateChanged(auth, async (user) => {

    if (user && user.uid === ADMIN_UID) {

        showDashboard();

        await loadMembers();

    }

    else {

        if (user) {

            await signOut(auth);

        }

        members = [];

        showLogin();

    }

});


// ========================================
// LOAD MEMBERS
// ========================================

async function loadMembers() {

    memberTable.innerHTML = `
        <tr>
            <td colspan="9" style="text-align:center;">
                Loading members...
            </td>
        </tr>
    `;

    try {

        const querySnapshot = await getDocs(
            collection(db, "members")
        );

        members = [];

        querySnapshot.forEach((document) => {

            members.push({

                id: document.id,

                ...document.data()

            });

        });

        displayMembers(members);

    }

    catch (error) {

        console.error("Error loading members:", error);

        memberTable.innerHTML = `
            <tr>
                <td colspan="9" style="text-align:center;">
                    Unable to load members. Please check your permissions.
                </td>
            </tr>
        `;

    }

}


// ========================================
// DISPLAY MEMBERS
// ========================================

function displayMembers(data) {

    memberTable.innerHTML = "";

    totalMembers.textContent = data.length;

    if (data.length === 0) {

        memberTable.innerHTML = `
            <tr>
                <td colspan="9" style="text-align:center;">
                    No members found.
                </td>
            </tr>
        `;

        return;

    }

    data.forEach(member => {

        const department = Array.isArray(member.department)
            ? member.department.join(", ")
            : (member.department || "Member");

        const row = document.createElement("tr");

        const photoCell = document.createElement("td");

        if (member.photoUrl) {

            const link = document.createElement("a");

            link.href = member.photoUrl;
            link.target = "_blank";
            link.rel = "noopener noreferrer";

            const image = document.createElement("img");

            image.src = member.photoUrl;
            image.alt = "Member passport";
            image.className = "passport";

            link.appendChild(image);

            photoCell.appendChild(link);

        }

        else {

            photoCell.textContent = "No Photo";

        }

        row.appendChild(photoCell);

        const fields = [
            member.fullName,
            member.phone,
            member.email,
            member.dateOfBirth,
            member.gender,
            member.address,
            department
        ];

        fields.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value || "";

            row.appendChild(cell);

        });

        const actionCell = document.createElement("td");

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";

        deleteButton.addEventListener("click", () => {

            deleteMember(member.id);

        });

        actionCell.appendChild(deleteButton);

        row.appendChild(actionCell);

        memberTable.appendChild(row);

    });

}


// ========================================
// DELETE MEMBER
// ========================================

async function deleteMember(id) {

    if (!confirm("Are you sure you want to delete this member?")) {

        return;

    }

    try {

        await deleteDoc(
            doc(db, "members", id)
        );

        alert("Member deleted successfully.");

        await loadMembers();

    }

    catch (error) {

        console.error("Delete error:", error);

        alert("Unable to delete this member.");

    }

}


// ========================================
// SEARCH MEMBERS
// ========================================

search.addEventListener("input", () => {

    const value = search.value.toLowerCase().trim();

    const filtered = members.filter(member => {

        const name = (member.fullName || "").toLowerCase();

        const phone = (member.phone || "").toLowerCase();

        const email = (member.email || "").toLowerCase();

        return (
            name.includes(value) ||
            phone.includes(value) ||
            email.includes(value)
        );

    });

    displayMembers(filtered);

});


// ========================================
// LOGOUT
// ========================================

logoutBtn.addEventListener("click", async () => {

    try {

        await signOut(auth);

        members = [];

        memberTable.innerHTML = "";

        totalMembers.textContent = "0";

        search.value = "";

        showLogin();

    }

    catch (error) {

        console.error("Logout error:", error);

        alert("Unable to log out. Please try again.");

    }

});