import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useLocalization } from "@/contexts/LocalizationContext";

export function ThemeToggle({ className, showLabel = false }: { className?: string; showLabel?: boolean }) {
  const { theme, setTheme } = useTheme();
  const { language } = useLocalization();
  const isEnglish = language === "en";
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isDark = mounted ? theme === "dark" : true;

  return (
    <Button
      variant="ghost"
      size={showLabel ? "sm" : "icon"}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={`${showLabel ? "gap-2 rounded-full transition-colors duration-300" : ""} ${className ?? ""}`}
      aria-label={isEnglish ? (isDark ? "Switch to light mode" : "Switch to dark mode") : (isDark ? "حالت روشن" : "حالت تاریک")}
      title={isEnglish ? (isDark ? "Light mode" : "Dark mode") : (isDark ? "حالت روشن" : "حالت تاریک")}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      {showLabel && <span>{isEnglish ? (isDark ? "Light mode" : "Dark mode") : (isDark ? "حالت روشن" : "حالت تاریک")}</span>}
    </Button>
  );
}
