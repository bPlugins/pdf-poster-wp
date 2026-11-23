import "./admin.scss";

(function ($) {
  $(document).ready(function () {
    $(document).on("click", ".pdfp-wm-intro__go", function (e) {
      e.preventDefault();
      var id = $(this).data("pdfp-enable");
      var $input = $('input[data-depend-id="' + id + '"]');
      if ($input.val() !== "1") {
        $input.closest(".csf--switcher").trigger("click");
      }
    });

    /** Offer only the themes this build can actually draw. */
    function pdfpSyncWatermarkThemes() {
      var map = (window.fpdfAdmin && fpdfAdmin.watermarkThemeTypes) || null;
      if (!map) return;

      var free = (window.fpdfAdmin && fpdfAdmin.watermarkFreeThemes) || null;

      var type = free ? "text" : ($('input[data-depend-id="watermark_type"]:checked').val() || "text");
      var $first = null;
      var stillValid = false;

      $('input[data-depend-id="watermark_theme"]').each(function () {
        var $input = $(this);
        var $item = $input.closest(".csf--image");
        var key = $input.val();
        var types = map[key];
        var ok = !types || $.inArray(type, types) !== -1;
        var locked = free && $.inArray(key, free) === -1;

        $item.toggle(!!(ok && !locked));

        if (ok && !locked) {
          if (!$first) $first = $item;
          if ($input.is(":checked")) stillValid = true;
        }
      });

      if (!stillValid && $first) $first.trigger("click");
    }

    $(document).on("change", 'input[data-depend-id="watermark_type"]', pdfpSyncWatermarkThemes);
    pdfpSyncWatermarkThemes();

    $(".fpdf_import_notice").on("click", function () {
      setCookie("fpdf_import_notice", "1", 17280000);
    });

    /** set cookie function */
    function setCookie(cookieName, cookieValue, expiryInSeconds) {
      var expiry = new Date();
      expiry.setTime(expiry.getTime() + 1000 * expiryInSeconds);
      document.cookie = cookieName + "=" + escape(cookieValue) + ";expires=" + expiry.toGMTString() + ";path=/";
    }

    $(document).on("click", ".pdfp_front_shortcode input", function (e) {
      e.preventDefault();

      const field = this;
      const text = $(field).data("value");

      /** Select the shortcode text in the field. */
      const done = () => $(field).parent().find(".htooltip").text("Copied");

      field.select();
      field.setSelectionRange(0, String(text).length);

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done, () => {
          document.execCommand("copy");
          done();
        });
        return;
      }

      document.execCommand("copy");
      done();
    });

    $(document).on("click", ".pdfp_shortcode_copy_btn", function (e) {
      e.preventDefault();

      const text = $(this).data("clipboard-text");
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
      } else {
        const tempInput = document.createElement("input");
        tempInput.value = text;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand("copy");
        document.body.removeChild(tempInput);
      }
      if ($(this).data('type') === 'icon') {
        $(this).css("width", "18px");
        setTimeout(() => {
          $(this).css("width", "22px");
        }, 200);
      } else {
        $(this).text("Copied!");
        setTimeout(() => {
          $(this).text(text);
        }, 2000);
      }
    });

    $(document).on("click", ".pdfp-copy-shortcode", function (e) {
      e.preventDefault();
      const $btn = $(this);
      const text = $btn.data("shortcode");
      const $textSpan = $btn.find(".copy-text");
      const originalText = $textSpan.text();

      if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
          $btn.addClass("copied");
          $textSpan.text("Copied!");
          setTimeout(() => {
            $btn.removeClass("copied");
            $textSpan.text(originalText);
          }, 2000);
        });
      } else {
        const tempInput = document.createElement("input");
        tempInput.value = text;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand("copy");
        document.body.removeChild(tempInput);
        
        $btn.addClass("copied");
        $textSpan.text("Copied!");
        setTimeout(() => {
          $btn.removeClass("copied");
          $textSpan.text(originalText);
        }, 2000);
      }
    });
  });
  $(document).on("mouseleave", ".pdfp_front_shortcode", function () {
    $(this).find(".htooltip").text("Copy to clipboard");
  });
})(jQuery);
