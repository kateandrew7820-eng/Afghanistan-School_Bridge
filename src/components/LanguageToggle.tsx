import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocalization } from "@/contexts/LocalizationContext";

export function LanguageToggle({ className }: { className?: string }) {
  const { language, setLanguage } = useLocalization();
  const isEnglish = language === "en";

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => setLanguage(isEnglish ? "fa" : "en")}
      className={`gap-1.5 ${className ?? ""}`}
      aria-label={isEnglish ? "Switch to Persian" : "Switch to English"}
      title={isEnglish ? "Persian" : "English"}
    >
      <Languages className="h-4 w-4" />
      <span>{isEnglish ? "EN" : "فا"}</span>
    </Button>
  );
}
