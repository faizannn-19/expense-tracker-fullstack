const form = document.getElementById("forgotPasswordForm");
const resetBtn = document.getElementById("resetBtn");
const message = document.getElementById("message");

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("email").value.trim();

  resetBtn.disabled = true;
  resetBtn.textContent = "Sending...";
  message.textContent = "";

  try {
    const response = await axios.post(
      "http://localhost:3000/password/forgotpassword",
      { email },
    );

    message.style.color = "#16a34a";
    message.textContent = response.data.message;

    form.reset();
  } catch (error) {
    message.style.color = "#dc2626";
    message.textContent =
      error.response?.data?.message ||
      "Something went wrong. Please try again.";
  } finally {
    resetBtn.disabled = false;
    resetBtn.textContent = "Send Reset Email";
  }
});
