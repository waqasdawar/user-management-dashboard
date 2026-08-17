const $ = id => document.getElementById(id);
const toggleClass = (el, cls, force) => el && el.classList.toggle(cls, force);

// LocalStorage se saved users load karein
let allFetchedUsers = JSON.parse(localStorage.getItem('user_management_data')) || [];

// Pagination Variables
let currentPage = 1;
const USERS_PER_PAGE = 5;

document.addEventListener("DOMContentLoaded", () => {
  renderUsersWithPagination();

  $("prev-btn")?.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      renderUsersWithPagination();
    }
  });

  $("next-btn")?.addEventListener("click", () => {
    const totalPages = Math.ceil(allFetchedUsers.length / USERS_PER_PAGE) || 1;
    if (currentPage < totalPages) {
      currentPage++;
      renderUsersWithPagination();
    }
  });

  $("search-input")?.addEventListener("input", filterUsers);
  $("open-add-modal-btn")?.addEventListener("click", () => openModal("add"));
  $("close-modal-btn")?.addEventListener("click", closeModal);
  $("cancel-modal-btn")?.addEventListener("click", e => { e.preventDefault(); closeModal(); });
  $("user-form")?.addEventListener("submit", handleFormSubmit);
  window.addEventListener("click", e => e.target === $("user-modal") && closeModal());
});

function renderUsersWithPagination() {
  const searchTerm = $("search-input")?.value.toLowerCase().trim() || "";
  
  let filtered = allFetchedUsers;
  if (searchTerm) {
    filtered = allFetchedUsers.filter(u => 
      `${u.first_name || ''} ${u.last_name || ''}`.toLowerCase().includes(searchTerm) || 
      (u.email && u.email.toLowerCase().includes(searchTerm))
    );
  }

  const totalPages = Math.ceil(filtered.length / USERS_PER_PAGE) || 1;
  if (currentPage > totalPages) currentPage = totalPages;

  const startIndex = (currentPage - 1) * USERS_PER_PAGE;
  const pageUsers = filtered.slice(startIndex, startIndex + USERS_PER_PAGE);

  // Update Page Info & Buttons
  if ($("page-info")) $("page-info").innerText = `Page ${currentPage} of ${totalPages}`;
  if ($("prev-btn")) $("prev-btn").disabled = currentPage <= 1;
  if ($("next-btn")) $("next-btn").disabled = currentPage >= totalPages;

  renderUsers(pageUsers);
}

function renderUsers(users) {
  const tbody = $("users-table-body");
  if (!tbody) return;
  if (!users?.length) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding: 24px; color: #94a3b8;">No users found.</td></tr>`;
    return;
  }
  tbody.innerHTML = users.map(u => `
    <tr id="user-row-${u.id}">
      <td>
        <div class="user-badge-container">
          <div class="user-icon-badge">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
          </div>
          <span>${u.first_name || ''}</span>
        </div>
      </td>
      <td>${u.last_name || ''}</td>
      <td style="color: #64748b;">${u.email || ''}</td>
      <td>
        <button class="btn btn-sm btn-edit" onclick="handleEditClick(${u.id})">Edit</button>
        <button class="btn btn-sm btn-delete" onclick="handleDeleteClick(${u.id})">Delete</button>
      </td>
    </tr>
  `).join('');
}

function filterUsers() {
  currentPage = 1;
  renderUsersWithPagination();
}

function openModal(mode, user = null) {
  $("user-form")?.reset();
  if (mode === "add") {
    if ($("modal-title")) $("modal-title").innerText = "Add User";
    if ($("user-id")) $("user-id").value = "";
  } else if (user) {
    if ($("modal-title")) $("modal-title").innerText = "Edit User";
    if ($("user-id")) $("user-id").value = user.id;
    if ($("user-name")) $("user-name").value = `${user.first_name || ''} ${user.last_name || ''}`.trim();
    if ($("user-email")) $("user-email").value = user.email || "";
    if ($("user-job")) $("user-job").value = user.job || "Product Designer";
  }
  toggleClass($("user-modal"), "hidden", false);
}

const closeModal = () => toggleClass($("user-modal"), "hidden", true);

window.handleEditClick = id => {
  const user = allFetchedUsers.find(u => String(u.id) === String(id));
  if (user) openModal("edit", user);
};

async function handleFormSubmit(e) {
  e.preventDefault();
  const id = $("user-id")?.value;
  const name = $("user-name")?.value.trim() || "";
  const email = $("user-email")?.value.trim() || "";
  const job = $("user-job")?.value.trim() || "";

  if (!name || !email || !job) {
    return Swal.fire({
      icon: 'warning',
      title: 'Validation Error',
      text: 'Please fill in all fields.'
    });
  }

  const isDuplicate = allFetchedUsers.some(u => 
    u.email && u.email.toLowerCase() === email.toLowerCase() && String(u.id) !== String(id)
  );

  if (isDuplicate) {
    return Swal.fire({
      icon: 'error',
      title: 'Duplicate Email!',
      text: 'This email address is already registered. Please use a unique email.'
    });
  }

  const isEdit = Boolean(id);
  const [first_name = name, ...rest] = name.split(" ");
  const last_name = rest.join(" ");

  if (isEdit) {
    const idx = allFetchedUsers.findIndex(u => String(u.id) === String(id));
    if (idx !== -1) {
      allFetchedUsers[idx] = { ...allFetchedUsers[idx], first_name, last_name, email, job };
    }
  } else {
    allFetchedUsers.unshift({ id: Date.now(), first_name, last_name, email, job });
  }

  saveAndRefresh();
  closeModal();

  Swal.fire({
    icon: 'success',
    title: isEdit ? 'User Updated!' : 'User Added!',
    timer: 1500,
    showConfirmButton: false
  });
}

window.handleDeleteClick = id => {
  Swal.fire({
    title: "Are you sure?",
    text: "You won't be able to revert this user deletion!",
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#dc2626",
    cancelButtonColor: "#6b7280",
    confirmButtonText: "Yes, delete it!"
  }).then(res => {
    if (res.isConfirmed) {
      allFetchedUsers = allFetchedUsers.filter(u => String(u.id) !== String(id));
      saveAndRefresh();
      Swal.fire({ title: "Deleted!", text: "User removed successfully.", icon: "success", timer: 1500, showConfirmButton: false });
    }
  });
};

function saveAndRefresh() {
  localStorage.setItem('user_management_data', JSON.stringify(allFetchedUsers));
  renderUsersWithPagination();
}