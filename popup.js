document.addEventListener("DOMContentLoaded", function () {
  const courseNameInput = document.getElementById("courseName");
  const assignmentList = document.getElementById("assignmentList");
  const addAssignmentBtn = document.getElementById("addAssignment");
  const submitBtn = document.getElementById("submit");
  const statusDiv = document.getElementById("status");

  function showStatus(message, type) {
    statusDiv.textContent = message;
    statusDiv.className = `status ${type}`;
    setTimeout(() => {
      statusDiv.style.display = "none";
    }, 5000);
  }

  function createAssignmentItem() {
    const item = document.createElement("div");
    item.className = "assignment-item";

    // Get current assignment count for default naming
    const currentCount =
      assignmentList.querySelectorAll(".assignment-item").length + 1;

    // Set default date to current date/time
    const now = new Date();
    const defaultDateTime = now.toISOString().slice(0, 16);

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

  // Initialize with one assignment
  assignmentList.appendChild(createAssignmentItem());

  addAssignmentBtn.addEventListener("click", function () {
    assignmentList.appendChild(createAssignmentItem());
    updateRemoveButtons();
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
