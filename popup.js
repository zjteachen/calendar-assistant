document.addEventListener("DOMContentLoaded", function () {
  const courseNameInput = document.getElementById("courseName");
  const assignmentList = document.getElementById("assignmentList");
  const addAssignmentBtn = document.getElementById("addAssignment");
  const submitBtn = document.getElementById("submit");
  const statusDiv = document.getElementById("status");
  const globalTimeInput = document.getElementById("globalTime");
  const applyGlobalTimeBtn = document.getElementById("applyGlobalTime");

  function showStatus(message, type) {
    statusDiv.textContent = message;
    statusDiv.className = `status ${type}`;
    setTimeout(() => {
      statusDiv.style.display = "none";
    }, 5000);
  }

  async function saveState() {
    const courseName = courseNameInput.value;
    const assignments = [];
    const items = assignmentList.querySelectorAll(".assignment-item");

    items.forEach((item) => {
      const name = item.querySelector(".assignment-name").value;
      const date = item.querySelector(".assignment-date").value;
      assignments.push({ name, date });
    });

    await browser.storage.local.set({
      courseName,
      assignments,
    });
  }

  async function loadState() {
    const data = await browser.storage.local.get(["courseName", "assignments"]);

    if (data.courseName) {
      courseNameInput.value = data.courseName;
    }

    if (data.assignments && data.assignments.length > 0) {
      assignmentList.innerHTML = "";
      data.assignments.forEach((assignment) => {
        const item = document.createElement("div");
        item.className = "assignment-item";

        item.innerHTML = `
          <input type="text" class="assignment-name" placeholder="Assignment name" value="${assignment.name}">
          <input type="datetime-local" class="assignment-date" value="${assignment.date}">
          <button class="remove-btn">×</button>
        `;

        const removeBtn = item.querySelector(".remove-btn");
        removeBtn.addEventListener("click", function () {
          item.remove();
          updateRemoveButtons();
          saveState();
        });

        assignmentList.appendChild(item);
      });
      updateRemoveButtons();
    } else {
      // Initialize with one assignment if no saved state
      assignmentList.appendChild(createAssignmentItem());
    }
  }

  function createAssignmentItem() {
    const item = document.createElement("div");
    item.className = "assignment-item";

    // Get current assignment count for default naming
    const currentCount =
      assignmentList.querySelectorAll(".assignment-item").length + 1;

    // Set default date to current date at 11:59 PM (in local time)
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const defaultDateTime = `${year}-${month}-${day}T23:59`;

    item.innerHTML = `
      <input type="text" class="assignment-name" placeholder="Assignment name" value="Assignment ${currentCount}">
      <input type="datetime-local" class="assignment-date" value="${defaultDateTime}">
      <button class="remove-btn">×</button>
    `;

    const removeBtn = item.querySelector(".remove-btn");
    removeBtn.addEventListener("click", function () {
      item.remove();
      updateRemoveButtons();
    });

    return item;
  }

  function updateRemoveButtons() {
    const items = assignmentList.querySelectorAll(".assignment-item");
    items.forEach((item, index) => {
      const removeBtn = item.querySelector(".remove-btn");
      removeBtn.style.display = items.length > 1 ? "block" : "none";
    });
  }

  // Load saved state or initialize with one assignment
  loadState();

  // Add input event listeners to save state on changes
  courseNameInput.addEventListener("input", saveState);

  // Use event delegation for assignment inputs since they're dynamically created
  assignmentList.addEventListener("input", saveState);

  addAssignmentBtn.addEventListener("click", function () {
    assignmentList.appendChild(createAssignmentItem());
    updateRemoveButtons();
    saveState();
  });

  applyGlobalTimeBtn.addEventListener("click", function () {
    const time = globalTimeInput.value;
    if (!time) return;

    const items = assignmentList.querySelectorAll(".assignment-item");
    items.forEach((item) => {
      const dateInput = item.querySelector(".assignment-date");
      if (dateInput.value) {
        // Keep the date part, just update the time
        const currentDate = dateInput.value.split("T")[0];
        dateInput.value = `${currentDate}T${time}`;
      }
    });
    saveState();
  });

  submitBtn.addEventListener("click", async function () {
    const courseName = courseNameInput.value.trim();

    if (!courseName) {
      showStatus("Please enter a course name", "error");
      return;
    }

    const assignments = [];
    const items = assignmentList.querySelectorAll(".assignment-item");

    for (const item of items) {
      const name = item.querySelector(".assignment-name").value.trim();
      const date = item.querySelector(".assignment-date").value;

      if (name && date) {
        assignments.push({ name, dueDate: date });
      }
    }

    if (assignments.length === 0) {
      showStatus(
        "Please add at least one assignment with a name and due date",
        "error",
      );
      return;
    }

    submitBtn.disabled = true;
    showStatus("Adding assignments to Google Tasks...", "info");

    try {
      const response = await browser.runtime.sendMessage({
        type: "ADD_TASKS",
        data: {
          courseName,
          assignments,
        },
      });

      if (response.success) {
        showStatus(
          `Successfully added ${assignments.length} assignment(s) to Google Tasks!`,
          "success",
        );
        courseNameInput.value = "";
        assignmentList.innerHTML = "";
        assignmentList.appendChild(createAssignmentItem());
        updateRemoveButtons();
        // Clear saved form state after successful submission (but preserve OAuth credentials)
        await browser.storage.local.remove(["courseName", "assignments"]);
        saveState();
      } else {
        showStatus(`Error: ${response.error}`, "error");
      }
    } catch (error) {
      showStatus(`Error: ${error.message}`, "error");
    } finally {
      submitBtn.disabled = false;
    }
  });

  updateRemoveButtons();
});
