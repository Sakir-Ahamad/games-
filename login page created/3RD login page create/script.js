(() => {
  "use strict";

  const STORAGE = {
    rememberedEmail: "forest_modal_remembered_email",
    users: "forest_modal_users",
    session: "forest_modal_session",
  };

  const modalBackdrop = document.getElementById("modalBackdrop");
  const wrapper = document.getElementById("authModal");
  const loginBox = document.getElementById("loginBox");
  const registerBox = document.getElementById("registerBox");

  const btnOpenModal = document.getElementById("btnOpenModal");
  const mobileOpenModal = document.getElementById("mobileOpenModal");
  const btnCloseModal = document.getElementById("btnCloseModal");
  const registerLink = document.getElementById("registerLink");
  const loginLink = document.getElementById("loginLink");

  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const loginStatus = document.getElementById("loginStatus");
  const registerStatus = document.getElementById("registerStatus");
  const rememberMe = document.getElementById("rememberMe");
  const forgotLink = document.getElementById("forgotLink");

  const menuToggle = document.getElementById("menuToggle");
  const mobileDrawer = document.getElementById("mobileDrawer");
  const navItems = document.querySelectorAll("[data-nav]");
  const toast = document.getElementById("toast");

  let toastTimer = null;
  let lastFocused = null;
  let tiltResetTimer = null;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Helpers ---------- */
  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function showToast(message) {
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 3000);
  }

  function setStatus(el, message, type = "info") {
    if (!message) {
      el.hidden = true;
      el.textContent = "";
      el.className = "status-msg";
      return;
    }
    el.hidden = false;
    el.textContent = message;
    el.className = `status-msg is-${type}`;
  }

  function setError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const errorEl = document.getElementById(errorId);
    const box = input?.closest(".input-box");
    if (errorEl) errorEl.textContent = message || "";
    if (box) box.classList.toggle("has-error", Boolean(message));
    if (input) input.setAttribute("aria-invalid", message ? "true" : "false");
  }

  function clearErrors(form) {
    form.querySelectorAll(".error-text").forEach((el) => {
      el.textContent = "";
    });
    form.querySelectorAll(".input-box").forEach((box) => {
      box.classList.remove("has-error");
    });
    form.querySelectorAll("input").forEach((input) => {
      input.removeAttribute("aria-invalid");
    });
  }

  function syncLabel(input) {
    input.classList.toggle("has-value", input.value.trim().length > 0);
  }

  function adjustHeight() {
    const isRegister = wrapper.classList.contains("active");
    const activePanel = isRegister ? registerBox : loginBox;
    const minHeight = isRegister ? 520 : 440;
    const contentHeight = activePanel.scrollHeight;
    wrapper.style.height = `${Math.max(minHeight, contentHeight)}px`;
  }

  function readUsers() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE.users) || "[]");
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  function saveUsers(users) {
    try {
      localStorage.setItem(STORAGE.users, JSON.stringify(users));
    } catch {
      // Ignore storage errors
    }
  }

  function updateNavAuthButton(user) {
    [btnOpenModal, mobileOpenModal].forEach((btn) => {
      if (!btn) return;
      btn.textContent = user ? `${user.username} • Logout` : "Login";
      btn.classList.toggle("is-logged-in", Boolean(user));
    });
  }

  /* ---------- Modal & 3D Switch Controls ---------- */
  function trigger3DSwing(directionClass) {
    if (reducedMotion) return;
    wrapper.classList.remove("tilt-to-register", "tilt-to-login");
    // Force reflow so rapid switches replay smoothly
    void wrapper.offsetWidth;
    wrapper.classList.add(directionClass);
    clearTimeout(tiltResetTimer);
    tiltResetTimer = setTimeout(() => {
      wrapper.classList.remove("tilt-to-register", "tilt-to-login");
    }, 540);
  }

  function switchToRegister() {
    clearErrors(loginForm);
    setStatus(loginStatus, "");
    setStatus(registerStatus, "");

    wrapper.classList.add("active");
    wrapper.setAttribute("aria-labelledby", "registerTitle");
    loginBox.setAttribute("aria-hidden", "true");
    registerBox.setAttribute("aria-hidden", "false");
    trigger3DSwing("tilt-to-register");
    adjustHeight();
    setTimeout(() => document.getElementById("registerUsername").focus(), 160);
  }

  function switchToLogin() {
    clearErrors(registerForm);
    setStatus(registerStatus, "");

    wrapper.classList.remove("active");
    wrapper.setAttribute("aria-labelledby", "loginTitle");
    loginBox.setAttribute("aria-hidden", "false");
    registerBox.setAttribute("aria-hidden", "true");
    trigger3DSwing("tilt-to-login");
    adjustHeight();
    setTimeout(() => document.getElementById("loginEmail").focus(), 160);
  }

  function openModal() {
    closeMobileMenu();
    lastFocused = document.activeElement;
    modalBackdrop.classList.add("active-popup");
    modalBackdrop.setAttribute("aria-hidden", "false");
    btnOpenModal.setAttribute("aria-expanded", "true");
    adjustHeight();
    setTimeout(() => {
      const target = wrapper.classList.contains("active")
        ? document.getElementById("registerUsername")
        : document.getElementById("loginEmail");
      target?.focus();
    }, 180);
  }

  function closeModal() {
    modalBackdrop.classList.remove("active-popup");
    modalBackdrop.setAttribute("aria-hidden", "true");
    btnOpenModal.setAttribute("aria-expanded", "false");
    wrapper.style.setProperty("--tilt-x", "0deg");
    wrapper.style.setProperty("--tilt-y", "0deg");
    clearErrors(loginForm);
    clearErrors(registerForm);
    setStatus(loginStatus, "");
    setStatus(registerStatus, "");

    if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus();
    }
  }

  /* ---------- Subtle 3D Perspective Tilt on Hover ---------- */
  if (!reducedMotion) {
    wrapper.addEventListener("mousemove", (event) => {
      if (!modalBackdrop.classList.contains("active-popup")) return;
      if (document.activeElement && wrapper.contains(document.activeElement) && document.activeElement.tagName === "INPUT") {
        wrapper.style.setProperty("--tilt-x", "0deg");
        wrapper.style.setProperty("--tilt-y", "0deg");
        return;
      }

      const rect = wrapper.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      wrapper.style.setProperty("--tilt-y", `${(x * 8).toFixed(2)}deg`);
      wrapper.style.setProperty("--tilt-x", `${(-y * 6).toFixed(2)}deg`);
    });

    wrapper.addEventListener("mouseleave", () => {
      wrapper.style.setProperty("--tilt-x", "0deg");
      wrapper.style.setProperty("--tilt-y", "0deg");
    });
  }

  /* ---------- Mobile Menu ---------- */
  function closeMobileMenu() {
    mobileDrawer.classList.remove("open");
    mobileDrawer.setAttribute("aria-hidden", "true");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open menu");
  }

  menuToggle.addEventListener("click", () => {
    const isOpen = mobileDrawer.classList.toggle("open");
    mobileDrawer.setAttribute("aria-hidden", String(!isOpen));
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  });

  navItems.forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const key = link.dataset.nav;
      navItems.forEach((item) => {
        item.classList.toggle("active", item.dataset.nav === key);
      });
      closeMobileMenu();
    });
  });

  /* ---------- Button & Keyboard Wiring ---------- */
  function handleNavLoginClick() {
    const activeSession = localStorage.getItem(STORAGE.session);
    if (activeSession) {
      localStorage.removeItem(STORAGE.session);
      updateNavAuthButton(null);
      showToast("You have been logged out.");
      return;
    }
    openModal();
  }

  btnOpenModal.addEventListener("click", handleNavLoginClick);
  mobileOpenModal.addEventListener("click", handleNavLoginClick);
  btnCloseModal.addEventListener("click", closeModal);

  registerLink.addEventListener("click", (event) => {
    event.preventDefault();
    switchToRegister();
  });

  loginLink.addEventListener("click", (event) => {
    event.preventDefault();
    switchToLogin();
  });

  modalBackdrop.addEventListener("click", (event) => {
    if (event.target === modalBackdrop) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (modalBackdrop.classList.contains("active-popup")) {
        closeModal();
      } else if (mobileDrawer.classList.contains("open")) {
        closeMobileMenu();
      }
    }
  });

  /* ---------- Password Toggle (Padlock Icon) ---------- */
  document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.dataset.togglePassword);
      if (!input) return;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.setAttribute("aria-pressed", String(show));
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
      input.focus();
    });
  });

  /* ---------- Floating Label Sync & Live Error Clear ---------- */
  document.querySelectorAll(".input-box input").forEach((input) => {
    syncLabel(input);
    input.addEventListener("input", () => {
      syncLabel(input);
      setError(input.id, `${input.id}Error`, "");
      adjustHeight();
    });
    input.addEventListener("focus", () => {
      wrapper.style.setProperty("--tilt-x", "0deg");
      wrapper.style.setProperty("--tilt-y", "0deg");
    });
  });

  document.getElementById("agreeTerms").addEventListener("change", () => {
    setError("agreeTerms", "agreeTermsError", "");
    adjustHeight();
  });

  forgotLink.addEventListener("click", (event) => {
    event.preventDefault();
    const email = document.getElementById("loginEmail").value.trim();
    if (email && isValidEmail(email)) {
      setStatus(loginStatus, `Reset instructions would be sent to ${email}.`, "info");
    } else {
      setStatus(loginStatus, "Enter your email first, then click Forgot Password?.", "info");
    }
    adjustHeight();
  });

  /* ---------- Form Submissions ---------- */
  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    setStatus(loginStatus, "");

    const emailInput = document.getElementById("loginEmail");
    const passwordInput = document.getElementById("loginPassword");
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    let valid = true;

    if (!email) {
      setError("loginEmail", "loginEmailError", "Please enter your email.");
      valid = false;
    } else if (!isValidEmail(email)) {
      setError("loginEmail", "loginEmailError", "Please enter a valid email address.");
      valid = false;
    }

    if (!password.trim()) {
      setError("loginPassword", "loginPasswordError", "Please enter your password.");
      valid = false;
    }

    adjustHeight();
    if (!valid) return;

    try {
      if (rememberMe.checked) {
        localStorage.setItem(STORAGE.rememberedEmail, email);
      } else {
        localStorage.removeItem(STORAGE.rememberedEmail);
      }
    } catch {
      // Ignore storage errors
    }

    const existing = readUsers().find(
      (user) => user.email.toLowerCase() === email.toLowerCase()
    );
    const sessionUser = {
      username: existing?.username || email.split("@")[0],
      email,
    };

    try {
      localStorage.setItem(STORAGE.session, JSON.stringify(sessionUser));
    } catch {
      // Ignore storage errors
    }

    updateNavAuthButton(sessionUser);
    setStatus(loginStatus, `Welcome back, ${sessionUser.username}!`, "success");
    adjustHeight();

    setTimeout(() => {
      passwordInput.value = "";
      syncLabel(passwordInput);
      closeModal();
      showToast(`Signed in as ${sessionUser.username}.`);
    }, 600);
  });

  registerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    setStatus(registerStatus, "");

    const usernameInput = document.getElementById("registerUsername");
    const emailInput = document.getElementById("registerEmail");
    const passwordInput = document.getElementById("registerPassword");
    const agreeTerms = document.getElementById("agreeTerms");

    const username = usernameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    let valid = true;

    if (!username) {
      setError("registerUsername", "registerUsernameError", "Please enter a username.");
      valid = false;
    } else if (username.length < 3) {
      setError("registerUsername", "registerUsernameError", "At least 3 characters required.");
      valid = false;
    }

    if (!email) {
      setError("registerEmail", "registerEmailError", "Please enter your email.");
      valid = false;
    } else if (!isValidEmail(email)) {
      setError("registerEmail", "registerEmailError", "Please enter a valid email address.");
      valid = false;
    }

    if (!password.trim()) {
      setError("registerPassword", "registerPasswordError", "Please create a password.");
      valid = false;
    } else if (password.length < 6) {
      setError("registerPassword", "registerPasswordError", "Password must be at least 6 characters.");
      valid = false;
    }

    if (!agreeTerms.checked) {
      setError("agreeTerms", "agreeTermsError", "Please agree to the terms & conditions.");
      valid = false;
    }

    adjustHeight();
    if (!valid) return;

    const users = readUsers();
    if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      setStatus(registerStatus, "Email already registered. Please log in.", "error");
      adjustHeight();
      return;
    }

    users.push({ username, email });
    saveUsers(users);

    const loginEmailInput = document.getElementById("loginEmail");
    loginEmailInput.value = email;
    syncLabel(loginEmailInput);

    registerForm.reset();
    registerForm.querySelectorAll(".input-box input").forEach(syncLabel);

    switchToLogin();
    setStatus(loginStatus, `Registered as ${username}! Please log in.`, "success");
    adjustHeight();
    document.getElementById("loginPassword").focus();
  });

  window.addEventListener("resize", () => {
    if (modalBackdrop.classList.contains("active-popup")) {
      adjustHeight();
    }
    if (window.innerWidth > 740 && mobileDrawer.classList.contains("open")) {
      closeMobileMenu();
    }
  });

  /* ---------- Hydrate Saved State ---------- */
  try {
    const remembered = localStorage.getItem(STORAGE.rememberedEmail);
    if (remembered) {
      const loginEmailInput = document.getElementById("loginEmail");
      loginEmailInput.value = remembered;
      rememberMe.checked = true;
      syncLabel(loginEmailInput);
    }

    const sessionUser = JSON.parse(localStorage.getItem(STORAGE.session) || "null");
    if (sessionUser?.username) {
      updateNavAuthButton(sessionUser);
    }
  } catch {
    // Ignore storage errors
  }

  adjustHeight();
})();
