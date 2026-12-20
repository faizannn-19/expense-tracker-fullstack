const form = document.getElementById("resetPasswordForm");
const message = document.getElementById("message");
const resetBtn = document.getElementById("resetBtn");

const id = window.location.pathname.split("/").pop();

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const password = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  if (password !== confirmPassword) {
    message.style.color = "red";
    message.textContent = "Passwords do not match.";
    return;
  }

  resetBtn.disabled = true;
  resetBtn.textContent = "Updating...";

  try {
    const response = await fetch(`/password/updatepassword/${id}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ password }),
    });

    const data = await response.json();

    message.style.color = response.ok ? "green" : "red";
    message.textContent = data.message;

    if (response.ok) {
      form.reset();
      resetBtn.textContent = "Password Updated";
      return;
    }
  } catch (error) {
    message.style.color = "red";
    message.textContent = "Something went wrong. Please try again.";
  }

  resetBtn.disabled = false;
  resetBtn.textContent = "Update Password";
});
