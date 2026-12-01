import { useState } from "react";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, LogIn } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api-client";
import { login, PASSWORD_REQUIRED, startPage } from "@/lib/auth";

export default function LogInPage() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const [staffNumber, setStaffNumber] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    // Only the owner needs a password. The backend tells us when that's the case,
    // so the browser never needs the staff list (which is now owner-only).
    const [needsPassword, setNeedsPassword] = useState(false);

    async function handleSubmit(e: React.SubmitEvent) {
        e.preventDefault();
        setError(null);

        const typed = staffNumber.trim();
        if (!typed) return setError("Skriv dit medarbejdernummer");
        if (needsPassword && !password) return setError(PASSWORD_REQUIRED);

        setBusy(true);
        try {
            // The backend checks the number (and the owner's password) and starts a session
            const me = await login(typed, needsPassword ? password : undefined);
            queryClient.setQueryData(["auth", "me"], me); // RequireRole knows who we are at once
            navigate(startPage[me.role], { replace: true });
        } catch (err) {
            if (err instanceof ApiError && err.status === 401 && err.message === PASSWORD_REQUIRED) {
                setNeedsPassword(true); // the owner: show the password field
            } else if (err instanceof ApiError) {
                setError(err.message);  // "Ukendt medarbejdernummer", "Forkert adgangskode"
            } else {
                setError("Kan ikke nå serveren. Prøv igen om lidt.");
            }
        } finally {
            setBusy(false);
        }
    }

    return (
        // Centred on the page, narrow like a typical login box
        <section className="mx-auto max-w-sm pt-6 md:pt-12">
            <div className="rounded-3xl border bg-card p-6 shadow-sm md:p-8">
                <h1 className="font-heading text-3xl font-medium tracking-tight">Medarbejder-login</h1>
                <p className="mt-2 text-muted-foreground">Skriv dit medarbejdernummer.</p>

                <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
                    <div className="grid gap-1.5">
                        <label htmlFor="staffNumber" className="text-sm font-medium">
                            Medarbejdernummer
                        </label>
                        <Input
                            id="staffNumber"
                            value={staffNumber}
                            onChange={(e) => {
                                setStaffNumber(e.target.value);
                                setError(null);          // old error disappears as soon as they type again
                                setNeedsPassword(false); // a new number: ask the backend again
                                setPassword("");
                            }}
                            autoComplete="username" // lets the browser/iPad remember it
                            autoCapitalize="characters"
                            autoFocus
                            className="h-12 text-lg tracking-wider"
                        />
                    </div>

                    {/* Only shown when the backend says this person needs a password (the owner) */}
                    {needsPassword && (
                        <div className="grid gap-1.5">
                            <label htmlFor="password" className="text-sm font-medium">
                                Adgangskode
                            </label>
                            {/* relative: the eye button is positioned inside the input */}
                            <div className="relative">
                                <Input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => {
                                        setPassword(e.target.value);
                                        setError(null);
                                    }}
                                    autoComplete="current-password"
                                    autoFocus // jump straight to the password when the field appears
                                    className="h-12 pr-11"
                                />
                                <button
                                    type="button" // so clicking it doesn't submit the form
                                    onClick={() => setShowPassword((v) => !v)}
                                    aria-label={showPassword ? "Skjul adgangskode" : "Vis adgangskode"}
                                    className="absolute top-1/2 right-1 grid size-10 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:text-foreground"
                                >
                                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                                </button>
                            </div>
                        </div>
                    )}

                    {error && (
                        <p role="alert" className="text-sm text-destructive">
                            {error}
                        </p>
                    )}

                    {/* busy: can't double-tap while the login request is on its way */}
                    <Button type="submit" className="h-12 w-full text-base" disabled={busy}>
                        <LogIn />
                        Log ind
                    </Button>
                </form>
            </div>

            <p className="mt-6 text-center text-sm text-muted-foreground">
                Kender du ikke dit nummer? Spørg ejeren.
            </p>
        </section>
    );
}