import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

type Theme = "light" | "dark" | "system";
const ORDER: Theme[] = ["light", "dark", "system"];

function readTheme(): Theme {
	try {
		const t = localStorage.getItem("theme");
		return t === "light" || t === "dark" ? t : "system";
	} catch {
		return "system";
	}
}

function applyTheme(theme: Theme) {
	const dark =
		theme === "dark" ||
		(theme === "system" &&
			window.matchMedia("(prefers-color-scheme: dark)").matches);
	document.documentElement.classList.toggle("dark", dark);
}

export function ThemeToggle() {
	// Start as null so server and first client render match.
	const [theme, setTheme] = useState<Theme | null>(null);

	useEffect(() => {
		setTheme(readTheme());
	}, []);

	useEffect(() => {
		if (theme !== "system") return;
		const mq = window.matchMedia("(prefers-color-scheme: dark)");
		const onChange = () => applyTheme("system");
		mq.addEventListener("change", onChange);
		return () => mq.removeEventListener("change", onChange);
	}, [theme]);

	function cycle() {
		const next = ORDER[(ORDER.indexOf(theme ?? "system") + 1) % ORDER.length];
		try {
			if (next === "system") localStorage.removeItem("theme");
			else localStorage.setItem("theme", next);
		} catch {}
		applyTheme(next);
		setTheme(next);
	}

	const Icon =
		theme === "light" ? SunIcon : theme === "dark" ? MoonIcon : MonitorIcon;
	const label = `Theme: ${theme ?? "system"}. Click to change.`;

	return (
		<Button
			variant="outline"
			size="icon"
			onClick={cycle}
			aria-label={label}
			title={label}
		>
			<Icon />
		</Button>
	);
}
