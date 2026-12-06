"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import PopUpDialog from "../../components/PopUpDialog";
import { labelStyles, primaryButtonStyles, secondaryButtonStyles } from "../../components/styles";

// empty on vercel, so calls go to /api on the same site and vercel passes them to azure
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";


const inputStyles =
  "mt-2 h-12 md:h-11 xl:h-12 w-full rounded-xl border border-line bg-night px-4 md:px-3 xl:px-4 text-base md:text-sm xl:text-base text-strong scheme-dark focus:border-strong focus:outline-none";

export default function ChangePasswordPage() {
  const router = useRouter();
  // what went wrong, null means there's nothing to show
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showPasswordChangedDialog, setShowPasswordChangedDialog] = useState(false);

  const handleChangePassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // clear the last error so an old one doesn't appear again
    setErrorMessage(null);

    // read what they typed, using each input's name
    const formData = new FormData(event.currentTarget);
    const oldPassword = formData.get("oldPassword");
    const newPassword = formData.get("newPassword");
    const confirmPassword = formData.get("confirmPassword");

    // check this here so we don't bother the backend
    if (newPassword !== confirmPassword) {
      setErrorMessage("New passwords don't match.");
      return;
    }

    try {
      // identity's own endpoint, it checks the old password and hashes the new one for us
      const response = await fetch(`${API_URL}/api/identity/manage/info`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ oldPassword, newPassword }),
      });

      // not logged in, send them back to the login page
      if (response.status === 401) {
        router.replace("/");
        return;
      }

      if (!response.ok) {
        const errorData = await response.json();
        // the keys are identity's error codes, e.g. "PasswordMismatch" when the current password is wrong
        const errors = errorData.errors ?? {};
        setErrorMessage(Object.values(errors).flat().join("\n"));
        return;
      }

      setShowPasswordChangedDialog(true);
    }
    catch (error) {
      console.error("Error changing password:", error);
      setErrorMessage("We can't reach the server right now. Try again in a minute.");
    }
  };

  return (
    <main className="flex min-h-screen flex-col">
      {/* it worked, so tell them and go back to the profile when they press OK */}
      {showPasswordChangedDialog && (
        <PopUpDialog
          title="Password changed"
          message="Your new password is saved. Use it next time you log in."
          firstButtonText="OK"
          onFirstButtonClick={() => router.push("/profile")}
        />
      )}

      {/* top bar, same as the other pages */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 md:px-8 xl:px-20 py-4 md:py-5">
        <p className="text-xl md:text-2xl font-bold tracking-tight">Lights Off</p>
        <Link href="/profile" className="text-sm xl:text-base font-semibold text-muted transition-colors hover:text-strong">
          Back to profile
        </Link>
      </header>

      <div className="mx-auto flex w-full max-w-xl xl:max-w-2xl flex-col gap-4 xl:gap-5 px-4 md:px-0 pt-4 xl:pt-8 pb-10">
        <h1 className="mb-2 md:mb-4 text-3xl md:text-4xl leading-tight font-semibold tracking-tight">Change password</h1>

        {/* each problem on its own line, same as the register page */}
        {errorMessage && (
          <p className="whitespace-pre-line text-sm text-red-500">
            {errorMessage}
          </p>
        )}

        <section className="rounded-2xl border border-line bg-field p-4 md:p-5 xl:p-6">
          <form onSubmit={handleChangePassword} className="flex flex-col gap-5">
            <label>
              <span className={labelStyles}>Current password</span>
              <input type="password" name="oldPassword" autoComplete="current-password" className={inputStyles} />
            </label>

            <label>
              <span className={labelStyles}>New password</span>
              <input type="password" name="newPassword" autoComplete="new-password" className={inputStyles} />
            </label>

            <label>
              <span className={labelStyles}>Confirm new password</span>
              <input type="password" name="confirmPassword" autoComplete="new-password" className={inputStyles} />
            </label>

            {/* buttons sit on the right */}
            <div className="flex justify-end gap-3">
              <Link href="/profile" className={`${secondaryButtonStyles} hover:-translate-y-1`}>
                Cancel
              </Link>
              <button type="submit" className={`${primaryButtonStyles} hover:-translate-y-1`}>
                Save password
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
