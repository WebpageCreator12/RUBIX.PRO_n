// Get references to the mobile menu button and the mobile menu container
const mobileMenuButton = document.getElementById('mobile-menu-button');
const mobileMenu = document.getElementById('mobile-menu');

// Add an event listener to the button to toggle the mobile menu visibility
mobileMenuButton.addEventListener('click', () => {
    // Toggle the 'hidden' class on the mobile menu div
    // Tailwind's 'hidden' class sets display: none;
    mobileMenu.classList.toggle('hidden');
});

document.addEventListener('DOMContentLoaded', () => {
    const consentBanner = document.getElementById('cookie-consent-banner');
    const acceptButton = document.getElementById('accept-cookies');
    const declineButton = document.getElementById('decline-cookies');

    // Check if consent has already been given
    const consentGiven = localStorage.getItem('cookieConsentGiven');

    if (!consentGiven) {
        // If consent not given, show the banner after a short delay for CSS transition
        setTimeout(() => {
            consentBanner.classList.remove('opacity-0', 'pointer-events-none');
        }, 100); // Small delay to allow initial HTML rendering
    } else {
        // If consent was already given, ensure banner is hidden immediately
        consentBanner.classList.add('hidden');
    }

    // Function to hide the banner and set consent
    function hideBannerAndSetConsent(accepted) {
        consentBanner.classList.add('opacity-0', 'pointer-events-none');
        setTimeout(() => {
            consentBanner.classList.add('hidden'); // Fully hide after transition
        }, 300); // Match transition duration

        localStorage.setItem('cookieConsentGiven', accepted ? 'true' : 'false');
        // You can add additional logic here based on 'accepted' status
        // e.g., if (accepted) { initializeAnalytics(); }
    }

    // Event listeners for buttons
    acceptButton.addEventListener('click', () => {
        hideBannerAndSetConsent(true);
    });

    declineButton.addEventListener('click', () => {
        hideBannerAndSetConsent(false);
    });
});