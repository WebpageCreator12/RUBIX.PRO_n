// Get references to the mobile menu button and the mobile menu container
const mobileMenuButton = document.getElementById('mobile-menu-button');
const mobileMenu = document.getElementById('mobile-menu');

// Add an event listener to the button to toggle the mobile menu visibility
mobileMenuButton.addEventListener('click', () => {
    // Toggle the 'hidden' class on the mobile menu div
    // Tailwind's 'hidden' class sets display: none;
    mobileMenu.classList.toggle('hidden');
});

// You could add more JavaScript here for shopping cart functionality,
// product filters, dynamic loading, etc.