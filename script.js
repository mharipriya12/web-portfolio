/* ==========================================================================
   Hari Priya Muthukrishnan — Portfolio Interactive Behavior
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const header = document.querySelector(".site-header");
  const navToggle = document.getElementById("navToggle");
  const navMenu = document.getElementById("navMenu");
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const sections = Array.from(document.querySelectorAll("main section[id]"));
  const backToTopBtn = document.getElementById("backToTop");

  // ==================== COPYRIGHT YEAR ====================
  const yearEl = document.getElementById("currentYear");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // ==================== PROFILE PHOTO FALLBACK ====================
  const profilePhoto = document.getElementById("profilePhoto");
  if (profilePhoto) {
    const photoFrame = profilePhoto.closest(".photo-frame");
    const showFallback = () => {
      if (photoFrame) photoFrame.classList.add("is-fallback");
    };
    profilePhoto.addEventListener("error", showFallback);
    if (profilePhoto.complete && profilePhoto.naturalWidth === 0) {
      showFallback();
    }
  }

  // ==================== MOBILE NAVIGATION ====================
  const closeNavMenu = () => {
    if (!navMenu || !navToggle) return;
    navMenu.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  };

  if (navToggle && navMenu) {
    navToggle.addEventListener("click", () => {
      const isOpen = navMenu.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navLinks.forEach((link) => {
      link.addEventListener("click", closeNavMenu);
    });

    document.addEventListener("click", (event) => {
      if (
        navMenu.classList.contains("open") &&
        !navMenu.contains(event.target) &&
        !navToggle.contains(event.target)
      ) {
        closeNavMenu();
      }
    });
  }

  // ==================== SCROLL SPY & FLOATING BACK-TO-TOP ====================
  const updateOnScroll = () => {
    const scrollY = window.scrollY;

    if (header) {
      header.classList.toggle("scrolled", scrollY > 12);
    }

    if (backToTopBtn) {
      backToTopBtn.classList.toggle("visible", scrollY > 360);
    }

    const offset = (header ? header.offsetHeight : 74) + 64;
    let currentId = sections[0]?.id || "home";

    for (const section of sections) {
      if (scrollY + offset >= section.offsetTop) {
        currentId = section.id;
      }
    }

    if (window.innerHeight + scrollY >= document.documentElement.scrollHeight - 24) {
      currentId = sections[sections.length - 1]?.id || currentId;
    }

    navLinks.forEach((link) => {
      const targetId = link.getAttribute("href")?.slice(1);
      link.classList.toggle("active", targetId === currentId);
    });
  };

  window.addEventListener("scroll", updateOnScroll, { passive: true });
  updateOnScroll();

  if (backToTopBtn) {
    backToTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // ==================== SCROLL REVEAL ANIMATIONS ====================
  const revealElements = Array.from(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const delay = Number(entry.target.dataset.delay || 0);
          window.setTimeout(() => {
            entry.target.classList.add("is-visible");
          }, delay);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -28px 0px" }
    );

    revealElements.forEach((el) => revealObserver.observe(el));
  } else {
    revealElements.forEach((el) => el.classList.add("is-visible"));
  }

  // ==================== RESUME MODAL & DOWNLOAD ====================
  const resumeModal = document.getElementById("resumeModal");
  const openResumeBtn = document.getElementById("openResumeBtn");
  const closeResumeBtn = document.getElementById("closeResumeBtn");
  const printResumeBtn = document.getElementById("printResumeBtn");
  const heroDownloadResumeBtn = document.getElementById("heroDownloadResumeBtn");
  const modalDownloadResumeBtn = document.getElementById("modalDownloadResumeBtn");
  const resumeHint = document.getElementById("resumeHint");

  const openResumeModal = (hintMessage = "") => {
    if (!resumeModal) return;
    if (resumeHint) {
      resumeHint.textContent = hintMessage;
    }
    resumeModal.hidden = false;
    document.body.style.overflow = "hidden";
    closeResumeBtn?.focus();
  };

  const closeResumeModal = () => {
    if (!resumeModal || resumeModal.hidden) return;
    resumeModal.hidden = true;
    document.body.style.overflow = "";
    openResumeBtn?.focus();
  };

  openResumeBtn?.addEventListener("click", () => openResumeModal(""));
  closeResumeBtn?.addEventListener("click", closeResumeModal);

  resumeModal?.addEventListener("click", (event) => {
    if (event.target === resumeModal) {
      closeResumeModal();
    }
  });

  printResumeBtn?.addEventListener("click", () => {
    window.print();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeNavMenu();
      closeResumeModal();
    }
  });

  // Verify resume.pdf exists before downloading when served over HTTP/HTTPS
  const handleResumeDownload = async (event) => {
    if (!window.location.protocol.startsWith("http")) {
      return;
    }

    event.preventDefault();
    const anchor = event.currentTarget;
    const pdfHref = anchor.getAttribute("href") || "resume.pdf";
    const downloadName = anchor.getAttribute("download") || "Hari_Priya_Muthukrishnan_Resume.pdf";

    try {
      const response = await fetch(pdfHref, { method: "HEAD" });
      if (response.ok) {
        const tempLink = document.createElement("a");
        tempLink.href = pdfHref;
        tempLink.download = downloadName;
        document.body.appendChild(tempLink);
        tempLink.click();
        document.body.removeChild(tempLink);
        return;
      }
    } catch {
      // Fall through to helpful modal notice below
    }

    openResumeModal(
      "Your original resume file (resume.pdf) is not yet in the project folder. Place your PDF as 'resume.pdf' next to index.html for one-click download, or use 'Print / Save Page as PDF' right now."
    );
  };

  heroDownloadResumeBtn?.addEventListener("click", handleResumeDownload);
  modalDownloadResumeBtn?.addEventListener("click", handleResumeDownload);

  // ==================== COPY EMAIL BUTTON ====================
  const copyEmailBtn = document.getElementById("copyEmailBtn");
  const contactEmailLink = document.getElementById("contactEmailLink");

  if (copyEmailBtn && contactEmailLink) {
    copyEmailBtn.addEventListener("click", async () => {
      const email = contactEmailLink.textContent.trim();
      try {
        await navigator.clipboard.writeText(email);
        copyEmailBtn.textContent = "Copied!";
      } catch {
        const tempInput = document.createElement("input");
        tempInput.value = email;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand("copy");
        document.body.removeChild(tempInput);
        copyEmailBtn.textContent = "Copied!";
      }

      window.setTimeout(() => {
        copyEmailBtn.textContent = "Copy";
      }, 2000);
    });
  }

  // ==================== VISITOR NOTIFICATION (SESSION-DEDUPED) ====================
  const getDeviceAndBrowserCategory = () => {
    const ua = navigator.userAgent || "";
    let browser = "Other";
    if (/Edg\//i.test(ua)) browser = "Edge";
    else if (/OPR\//i.test(ua) || /Opera/i.test(ua)) browser = "Opera";
    else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = "Chrome";
    else if (/Firefox\//i.test(ua)) browser = "Firefox";
    else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = "Safari";

    let device = "Desktop";
    if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) {
      device = "Tablet";
    } else if (/Mobi|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
      device = "Mobile";
    }

    return { browser, device };
  };

  const notifyWebsiteVisit = async () => {
    if (!window.location.protocol.startsWith("http")) return;

    const sessionKey = "hp_portfolio_visit_sent";
    try {
      if (window.sessionStorage.getItem(sessionKey)) return;
      window.sessionStorage.setItem(sessionKey, "1");
    } catch {
      // Proceed if sessionStorage is restricted
    }

    const { browser, device } = getDeviceAndBrowserCategory();
    const payload = {
      event: "Website Visitor",
      visitedAt: new Date().toISOString(),
      page: window.location.pathname || "/",
      referrer: document.referrer || "Direct / Not provided",
      browser,
      device,
    };

    try {
      const response = await fetch("/api/visit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: true,
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        if (data && data.configured === false) {
          console.info("Visitor notification endpoint is reachable, awaiting Resend API configuration.");
        }
      }
    } catch {
      // Static-only preview without backend; fail silently for visitors
    }
  };

  notifyWebsiteVisit();

  // ==================== CONTACT FORM VALIDATION & SUBMIT ====================
  const contactForm = document.getElementById("contactForm");
  const formStatus = document.getElementById("formStatus");
  const submitContactBtn = document.getElementById("submitContactBtn");

  if (contactForm) {
    const fields = {
      name: {
        input: document.getElementById("senderName"),
        error: document.getElementById("nameError"),
        validate: (v) => (v.trim().length >= 2 ? "" : "Please enter your name (at least 2 characters)."),
      },
      email: {
        input: document.getElementById("senderEmail"),
        error: document.getElementById("emailError"),
        validate: (v) =>
          /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "" : "Please enter a valid email address.",
      },
      subject: {
        input: document.getElementById("messageSubject"),
        error: document.getElementById("subjectError"),
        validate: (v) => (v.trim().length >= 3 ? "" : "Please enter a short subject."),
      },
      message: {
        input: document.getElementById("messageBody"),
        error: document.getElementById("messageError"),
        validate: (v) => (v.trim().length >= 10 ? "" : "Please write a message (at least 10 characters)."),
      },
    };

    const validateField = (key) => {
      const field = fields[key];
      if (!field?.input || !field?.error) return true;
      const msg = field.validate(field.input.value);
      field.error.textContent = msg;
      field.input.classList.toggle("invalid", Boolean(msg));
      return !msg;
    };

    Object.keys(fields).forEach((key) => {
      fields[key].input?.addEventListener("input", () => {
        if (fields[key].input.classList.contains("invalid")) {
          validateField(key);
        }
      });
    });

    const showStatusWithMailtoFallback = (message, name, email, subject, body) => {
      if (!formStatus) return;
      const recipient = "haripriya61912@gmail.com";
      const mailtoBody = `Name: ${name}\nEmail: ${email}\n\n${body}`;
      const mailtoUrl = `mailto:${recipient}?subject=${encodeURIComponent(
        subject
      )}&body=${encodeURIComponent(mailtoBody)}`;

      formStatus.className = "form-status info";
      formStatus.textContent = `${message} `;

      const fallbackLink = document.createElement("a");
      fallbackLink.href = mailtoUrl;
      fallbackLink.className = "status-fallback-link";
      fallbackLink.textContent = `Send via your email app (${recipient})`;
      formStatus.appendChild(fallbackLink);
    };

    contactForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (formStatus) {
        formStatus.textContent = "";
        formStatus.className = "form-status";
      }

      const allValid = Object.keys(fields)
        .map((key) => validateField(key))
        .every(Boolean);

      if (!allValid) {
        const firstInvalid = Object.values(fields).find((f) => f.input?.classList.contains("invalid"));
        firstInvalid?.input?.focus();
        return;
      }

      const payload = {
        name: fields.name.input.value.trim(),
        email: fields.email.input.value.trim(),
        subject: fields.subject.input.value.trim(),
        message: fields.message.input.value.trim(),
      };

      if (!window.location.protocol.startsWith("http")) {
        showStatusWithMailtoFallback(
          "This page is currently opened as a local file, so the backend API is inactive.",
          payload.name,
          payload.email,
          payload.subject,
          payload.message
        );
        return;
      }

      const originalBtnText = submitContactBtn ? submitContactBtn.textContent : "Send Message";
      if (submitContactBtn) {
        submitContactBtn.disabled = true;
        submitContactBtn.textContent = "Sending...";
      }

      try {
        const response = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const data = await response.json().catch(() => ({}));

        if (response.ok && data.ok) {
          if (formStatus) {
            formStatus.textContent = `Thank you, ${payload.name}! Your message has been sent to Hari Priya.`;
            formStatus.className = "form-status success";
          }
          contactForm.reset();
        } else if (response.status === 503 || data.configured === false) {
          showStatusWithMailtoFallback(
            "The email delivery service is not configured on this server yet.",
            payload.name,
            payload.email,
            payload.subject,
            payload.message
          );
        } else {
          if (formStatus) {
            formStatus.textContent =
              data.error || "Unable to send your message right now. Please try emailing haripriya61912@gmail.com directly.";
            formStatus.className = "form-status error";
          }
        }
      } catch {
        showStatusWithMailtoFallback(
          "Could not reach the backend email endpoint.",
          payload.name,
          payload.email,
          payload.subject,
          payload.message
        );
      } finally {
        if (submitContactBtn) {
          submitContactBtn.disabled = false;
          submitContactBtn.textContent = originalBtnText;
        }
      }
    });
  }
});
