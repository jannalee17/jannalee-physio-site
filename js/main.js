/* Jannalee Physiotherapy — minimal site JS
   Mobile nav toggle + static contact-form confirmation.
   No backend; form submission is intercepted and shows a thank-you message. */

(function () {
  "use strict";

  /* ---- Mobile nav toggle ---- */
  var toggle = document.getElementById("navToggle");
  var nav = document.getElementById("primaryNav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    // Close the menu when a link is tapped (mobile)
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A" && nav.classList.contains("open")) {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---- Contact form ("Send us a message") -> TMT ---- */
  /* Submissions POST to a TMT (LeadConnector) inbound-webhook trigger, which
     creates the contact, tags them "new lead", and emails admin@ so Karen can
     follow up. The webhook URL is safe to expose in page code -- it accepts
     submissions but holds no account access. UX is optimistic: we confirm on
     screen and fire the POST in the background, because a static page can't
     read a cross-origin webhook response reliably. */
  var CONTACT_WEBHOOK = "https://services.leadconnectorhq.com/hooks/7bdXPvqO8stQa9HKN74K/webhook-trigger/31a7d664-edc9-42b3-86c9-c3e7657183ab";
  var form = document.getElementById("contactForm");
  var formLoadedAt = Date.now();
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      function fieldVal(id) {
        var el = document.getElementById(id);
        return el ? el.value.trim() : "";
      }
      // Spam lock (Dec 2026): bots filled the form ~20x a day with names like
      // "uNnDjImPiasysVnHhiRyIuCN". Any of these = bot: the hidden box is
      // filled, the form was sent under 4 seconds after the page loaded, or
      // the name is one long run of letters with 3+ capitals in the middle.
      // A bot gets the normal thank-you message, but nothing is sent to TMT.
      // Pitch lock (Dec 16 2026): after the bots stopped, sellers started
      // typing pitches by hand (an SEO "expert" with a WhatsApp link, a
      // Spanish press-release offer). A message with a web link, WhatsApp,
      // SEO/marketing-agency words or that Spanish pitch is treated the same.
      var nm = fieldVal("name");
      var msg = fieldVal("message").toLowerCase();
      var looksLikePitch =
        /https?:\/\/|www\.|\.com\/|wa\.me|whats\s?app|\bseo\b|backlink|digital market|guest post|dear sir|marketing agency|web design|google ranking|first page of google|nos gustar|peri[oó]dico|noticia/.test(msg);
      var looksLikeBot =
        looksLikePitch ||
        fieldVal("website") !== "" ||
        Date.now() - formLoadedAt < 4000 ||
        (/^[A-Za-z]{12,}$/.test(nm) && (nm.slice(1).match(/[A-Z]/g) || []).length >= 3 &&
         (nm.match(/[a-z]/g) || []).length >= 3);
      var payload = {
        name: fieldVal("name"),
        phone: fieldVal("phone"),
        email: fieldVal("email"),
        service: fieldVal("service"),
        preferred: fieldVal("preferred"),
        message: fieldVal("message"),
        source: "Website - Send us a message"
      };
      if (!looksLikeBot) fetch(CONTACT_WEBHOOK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).catch(function () {
        /* Swallow network/CORS errors -- the lead may still have reached TMT,
           and we don't want to alarm the visitor. Verified end-to-end on setup. */
      });
      var success = document.getElementById("formSuccess");
      if (success) {
        success.classList.add("show");
        success.setAttribute("tabindex", "-1");
        success.focus();
      }
      form.reset();
      if (success) success.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  /* ---- Team bios + booking requests open in popups (team page) ---- */
  /* "Read Bio" copies a card's hidden bio into #bioModal. "Book with Me"
     opens #bookModal pre-set to that physio; submitting sends Karen a request. */
  var bioModal = document.getElementById("bioModal");
  var bookModal = document.getElementById("bookModal");
  var lastTrigger = null;

  function showModal(modalEl, focusEl) {
    modalEl.hidden = false;
    document.body.classList.add("modal-open");
    if (focusEl) focusEl.focus();
  }
  function hideModal(modalEl) {
    modalEl.hidden = true;
    if ((!bioModal || bioModal.hidden) && (!bookModal || bookModal.hidden)) {
      document.body.classList.remove("modal-open");
    }
  }
  function closeAndRestore(modalEl) {
    hideModal(modalEl);
    if (lastTrigger) { lastTrigger.focus(); lastTrigger = null; }
  }
  function bindClose(modalEl) {
    modalEl.addEventListener("click", function (e) {
      if (e.target.hasAttribute("data-close")) closeAndRestore(modalEl);
    });
  }

  /* Open the booking-request form, pre-set to a physio */
  function openBook(physioName, trigger) {
    if (!bookModal) return;
    var field = document.getElementById("bookPhysioField");
    var nameSpan = document.getElementById("bookPhysioName");
    var form = document.getElementById("bookForm");
    var success = document.getElementById("bookSuccess");
    if (form) { form.reset(); form.hidden = false; }
    if (success) success.classList.remove("show");
    if (field) field.value = physioName || "";
    if (nameSpan) nameSpan.textContent = physioName || "";
    lastTrigger = trigger || lastTrigger;
    showModal(bookModal, document.getElementById("bookName"));
  }

  /* Bio popup */
  if (bioModal) {
    var mName = document.getElementById("bioModalName");
    var mCreds = document.getElementById("bioModalCreds");
    var mBio = document.getElementById("bioModalBio");
    var mBook = document.getElementById("bioModalBook");

    document.querySelectorAll(".member-readbio").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var card = btn.closest(".member");
        if (!card) return;
        var name = card.querySelector(".member-name");
        var creds = card.querySelector(".member-creds");
        var bio = card.querySelector(".member-bio-content");
        mName.textContent = name ? name.textContent : "";
        mCreds.textContent = creds ? creds.textContent : "";
        mBio.innerHTML = bio ? bio.innerHTML : "";
        mBook.hidden = !card.querySelector(".member-book");
        lastTrigger = btn;
        showModal(bioModal, bioModal.querySelector(".bio-modal-close"));
      });
    });

    // From the bio popup, the Book button opens the booking form for that person
    if (mBook) {
      mBook.addEventListener("click", function () {
        var name = mName.textContent;
        hideModal(bioModal);
        openBook(name, mBook);
      });
    }
    bindClose(bioModal);
  }

  /* Card "Book with Me" buttons (only the ones inside a .member card) */
  document.querySelectorAll(".member .member-book").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var card = btn.closest(".member");
      var name = card ? card.querySelector(".member-name") : null;
      openBook(name ? name.textContent : "", btn);
    });
  });

  /* Booking form submit + close */
  if (bookModal) {
    var bookForm = document.getElementById("bookForm");
    var bookSuccess = document.getElementById("bookSuccess");
    var bookSuccessName = document.getElementById("bookSuccessName");
    var bookField = document.getElementById("bookPhysioField");
    if (bookForm) {
      bookForm.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!bookForm.checkValidity()) { bookForm.reportValidity(); return; }
        /* TODO: POST to a form backend (Formspree / GHL webhook) so Karen gets
           the request by email. Until that's wired, this confirms on screen only. */
        if (bookSuccessName) bookSuccessName.textContent = bookField ? bookField.value : "";
        bookForm.hidden = true;
        if (bookSuccess) bookSuccess.classList.add("show");
      });
    }
    bindClose(bookModal);
  }

  /* Esc closes whichever popup is open */
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (bookModal && !bookModal.hidden) closeAndRestore(bookModal);
    else if (bioModal && !bioModal.hidden) closeAndRestore(bioModal);
  });
})();
