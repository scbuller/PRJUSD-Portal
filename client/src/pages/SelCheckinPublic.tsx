import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Heart,
  Smile,
  Meh,
  Frown,
  AlertCircle,
  Loader2,
  CheckCircle,
  Globe,
  MessageSquare,
} from "lucide-react";
import logoFull from "@assets/PRJUSD_Window_Color_Tagline_1770432785873.png";

type Language = {
  code: string;
  label: string;
  nativeLabel: string;
};

const LANGUAGES: Language[] = [
  { code: "en", label: "English", nativeLabel: "English" },
  { code: "es", label: "Spanish", nativeLabel: "Espanol" },
  { code: "vi", label: "Vietnamese", nativeLabel: "Tieng Viet" },
  { code: "tl", label: "Tagalog", nativeLabel: "Tagalog" },
  { code: "zh", label: "Chinese", nativeLabel: "Zhongwen" },
  { code: "ko", label: "Korean", nativeLabel: "Hangugeo" },
  { code: "ar", label: "Arabic", nativeLabel: "Arabi" },
];

const TRANSLATIONS: Record<string, Record<string, string>> = {
  en: {
    title: "How Are You Feeling Today?",
    subtitle: "Your feelings matter. This check-in is private and helps us support you.",
    studentId: "Enter Your Student ID Number",
    studentIdPlaceholder: "e.g. 12345",
    howFeeling: "Select how you're feeling:",
    great: "Great",
    good: "Good",
    okay: "Okay",
    struggling: "Struggling",
    crisis: "Crisis",
    noteLabel: "Anything else you'd like to share? (optional)",
    notePlaceholder: "You can write anything here...",
    needToTalk: "I need to talk to someone",
    talkAboutLabel: "What would you like to talk about?",
    talkAboutPlaceholder: "Please let us know so we can help you...",
    submit: "Submit Check-In",
    submitting: "Submitting...",
    successTitle: "Thank You!",
    successMessage: "Your check-in has been recorded. If you asked to talk to someone, a counselor will reach out to you soon.",
    submitAnother: "Submit Another Check-In",
    errorRequired: "Please enter your Student ID and select how you're feeling",
    language: "Language",
  },
  es: {
    title: "Como te sientes hoy?",
    subtitle: "Tus sentimientos importan. Este registro es privado y nos ayuda a apoyarte.",
    studentId: "Ingresa tu numero de identificacion estudiantil",
    studentIdPlaceholder: "ej. 12345",
    howFeeling: "Selecciona como te sientes:",
    great: "Genial",
    good: "Bien",
    okay: "Regular",
    struggling: "Dificil",
    crisis: "Crisis",
    noteLabel: "Algo mas que quieras compartir? (opcional)",
    notePlaceholder: "Puedes escribir lo que quieras aqui...",
    needToTalk: "Necesito hablar con alguien",
    talkAboutLabel: "De que te gustaria hablar?",
    talkAboutPlaceholder: "Por favor, cuentanos para que podamos ayudarte...",
    submit: "Enviar registro",
    submitting: "Enviando...",
    successTitle: "Gracias!",
    successMessage: "Tu registro ha sido guardado. Si pediste hablar con alguien, un consejero se comunicara contigo pronto.",
    submitAnother: "Enviar otro registro",
    errorRequired: "Por favor ingresa tu ID de estudiante y selecciona como te sientes",
    language: "Idioma",
  },
  vi: {
    title: "Hom nay ban cam thay the nao?",
    subtitle: "Cam xuc cua ban rat quan trong. Viec dang ky nay la rieng tu va giup chung toi ho tro ban.",
    studentId: "Nhap ma so hoc sinh cua ban",
    studentIdPlaceholder: "vd. 12345",
    howFeeling: "Chon cam xuc cua ban:",
    great: "Tuyet voi",
    good: "Tot",
    okay: "Binh thuong",
    struggling: "Kho khan",
    crisis: "Khung hoang",
    noteLabel: "Ban muon chia se them gi khong? (tuy chon)",
    notePlaceholder: "Ban co the viet bat cu dieu gi...",
    needToTalk: "Toi can noi chuyen voi ai do",
    talkAboutLabel: "Ban muon noi ve dieu gi?",
    talkAboutPlaceholder: "Hay cho chung toi biet de chung toi co the giup ban...",
    submit: "Gui",
    submitting: "Dang gui...",
    successTitle: "Cam on ban!",
    successMessage: "Viec dang ky cua ban da duoc ghi lai. Neu ban yeu cau noi chuyen, co van se lien he voi ban som.",
    submitAnother: "Gui them mot lan nua",
    errorRequired: "Vui long nhap ma so hoc sinh va chon cam xuc cua ban",
    language: "Ngon ngu",
  },
  tl: {
    title: "Kumusta ka ngayon?",
    subtitle: "Mahalaga ang iyong nararamdaman. Ang check-in na ito ay pribado at tumutulong sa amin na suportahan ka.",
    studentId: "Ilagay ang iyong Student ID Number",
    studentIdPlaceholder: "hal. 12345",
    howFeeling: "Piliin kung ano ang iyong nararamdaman:",
    great: "Magaling",
    good: "Mabuti",
    okay: "Okey",
    struggling: "Nahihirapan",
    crisis: "Krisis",
    noteLabel: "May gusto ka pa bang ibahagi? (opsyonal)",
    notePlaceholder: "Maaari kang magsulat ng kahit ano dito...",
    needToTalk: "Kailangan kong makausap ang isang tao",
    talkAboutLabel: "Ano ang gusto mong pag-usapan?",
    talkAboutPlaceholder: "Sabihin mo sa amin para matulungan ka namin...",
    submit: "Isumite",
    submitting: "Isinusumite...",
    successTitle: "Salamat!",
    successMessage: "Naitala na ang iyong check-in. Kung humingi ka ng kausap, makikipag-ugnayan sa iyo ang isang tagapayo.",
    submitAnother: "Magsumite ng isa pa",
    errorRequired: "Mangyaring ilagay ang iyong Student ID at piliin kung ano ang iyong nararamdaman",
    language: "Wika",
  },
  zh: {
    title: "Ni jintian gangjue zenmeyang?",
    subtitle: "Ni de gangshou hen zhongyao. Zhe ge dengji shi siren de, bangzhu women zhichi ni.",
    studentId: "Shuru ni de xuesheng ID haoma",
    studentIdPlaceholder: "li. 12345",
    howFeeling: "Xuanze ni de gangjue:",
    great: "Feichang hao",
    good: "Hao",
    okay: "Hai xing",
    struggling: "Kunnan",
    crisis: "Weiji",
    noteLabel: "Hai you shenme xiang fenxiang de ma? (kexuan)",
    notePlaceholder: "Ni keyi xie renhe dongxi...",
    needToTalk: "Wo xuyao he ren tantan",
    talkAboutLabel: "Ni xiang tan shenme?",
    talkAboutPlaceholder: "Qing gaosu women, yibian women neng bangzhu ni...",
    submit: "Tijiao",
    submitting: "Zhengzai tijiao...",
    successTitle: "Xiexie!",
    successMessage: "Ni de dengji yijing beiji lu. Ruguo ni yaoqiu he ren tanhua, fudaoyuan jiang jinkuai lianxi ni.",
    submitAnother: "Zai tijiao yige",
    errorRequired: "Qing shuru ni de xuesheng ID bing xuanze ni de gangjue",
    language: "Yuyan",
  },
  ko: {
    title: "Oneul gibuni eotteoseyo?",
    subtitle: "Dangsinui gamjeongeun jungyohamnida. I chekeuin-eun gaeinjeogiyo, dangsinui jiwoneul wihan geosipnida.",
    studentId: "Haksaeng ID beonhoreul ipryeokhaseyo",
    studentIdPlaceholder: "ye. 12345",
    howFeeling: "Gibun-eul seontaekhaseyo:",
    great: "Choegoye",
    good: "Joh-ayo",
    okay: "Gwaenchanh-ayo",
    struggling: "Him-deuleoyo",
    crisis: "Wigi",
    noteLabel: "Deo nanugosip-eun ge issnayo? (seontaeg)",
    notePlaceholder: "Mueodeun sseuseyo...",
    needToTalk: "Nugungawa iyagihago sip-eoyo",
    talkAboutLabel: "Mueose daehae iyagihago sipnayo?",
    talkAboutPlaceholder: "Dowadeuril su issge allyeojuseyo...",
    submit: "Jechul",
    submitting: "Jechulhaneun jung...",
    successTitle: "Gamsahamnida!",
    successMessage: "Chekeuin-i girogeodoeeotseupnida. Sangdam-eul yocheonghan gyeong-u, sangdamsa-ga gog yeonlakdeurilgeosibnida.",
    submitAnother: "Hana deo jechulhagi",
    errorRequired: "Haksaeng ID-reul ipryeokago gibun-eul seontaekhaseyo",
    language: "Eon-eo",
  },
  ar: {
    title: "Kayf tash'ur alyawm?",
    subtitle: "Masha'iruk muhimma. Hadha at-tasjil khass wa yusa'iduna fi da'mak.",
    studentId: "Adkhil raqm hawiyyat at-talib",
    studentIdPlaceholder: "mathal. 12345",
    howFeeling: "Ikhtar kayf tash'ur:",
    great: "Ra'i'",
    good: "Jayyid",
    okay: "Hasanan",
    struggling: "Mu'ani",
    crisis: "Azma",
    noteLabel: "Hal turid musharakat shay' akhar? (ikhtiyari)",
    notePlaceholder: "Yumkinuk kitabat ay shay' huna...",
    needToTalk: "Ahtaj an atahaddath ma' ahad",
    talkAboutLabel: "An madha turid an tatahaddath?",
    talkAboutPlaceholder: "Akhbirna likay nastati' musa'adatak...",
    submit: "Irsal",
    submitting: "Jari al-irsal...",
    successTitle: "Shukran!",
    successMessage: "Tam tasjil check-in al-khass bik. Idha talabta at-tahadduth ma' ahad, sa yatawasal ma'ak al-murshid qariban.",
    submitAnother: "Irsal akhar",
    errorRequired: "Min fadlik adkhil raqm hawiyyat at-talib wa ikhtar kayf tash'ur",
    language: "Lugha",
  },
};

const MOODS = [
  { value: "great", icon: Heart, color: "text-green-500", bgClass: "bg-green-500/10 border-green-500/30", selectedBg: "bg-green-500/20 border-green-500 ring-2 ring-green-500/30" },
  { value: "good", icon: Smile, color: "text-blue-500", bgClass: "bg-blue-500/10 border-blue-500/30", selectedBg: "bg-blue-500/20 border-blue-500 ring-2 ring-blue-500/30" },
  { value: "okay", icon: Meh, color: "text-yellow-500", bgClass: "bg-yellow-500/10 border-yellow-500/30", selectedBg: "bg-yellow-500/20 border-yellow-500 ring-2 ring-yellow-500/30" },
  { value: "struggling", icon: Frown, color: "text-orange-500", bgClass: "bg-orange-500/10 border-orange-500/30", selectedBg: "bg-orange-500/20 border-orange-500 ring-2 ring-orange-500/30" },
  { value: "crisis", icon: AlertCircle, color: "text-red-500", bgClass: "bg-red-500/10 border-red-500/30", selectedBg: "bg-red-500/20 border-red-500 ring-2 ring-red-500/30" },
] as const;

export default function SelCheckinPublic() {
  const [lang, setLang] = useState("en");
  const [studentIdNumber, setStudentIdNumber] = useState("");
  const [selectedMood, setSelectedMood] = useState("");
  const [note, setNote] = useState("");
  const [needsToTalk, setNeedsToTalk] = useState(false);
  const [talkAboutReason, setTalkAboutReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  const submitMutation = useMutation({
    mutationFn: async (data: { studentIdNumber: string; mood: string; note?: string; needsToTalk: boolean; talkAboutReason?: string }) => {
      const res = await apiRequest("POST", "/api/sel-checkins/public", data);
      return res.json();
    },
    onSuccess: () => {
      setSubmitted(true);
    },
    onError: async (err: any) => {
      let message = "Something went wrong. Please try again.";
      try {
        if (err?.message) message = err.message;
      } catch {}
      toast({ title: "Error", description: message, variant: "destructive" });
    },
  });

  const handleSubmit = () => {
    if (!studentIdNumber.trim() || !selectedMood) {
      toast({ title: "Required", description: t.errorRequired, variant: "destructive" });
      return;
    }
    if (needsToTalk && !talkAboutReason.trim()) {
      toast({ title: "Required", description: t.talkAboutLabel, variant: "destructive" });
      return;
    }
    submitMutation.mutate({
      studentIdNumber: studentIdNumber.trim(),
      mood: selectedMood,
      note: note || undefined,
      needsToTalk,
      talkAboutReason: needsToTalk ? talkAboutReason : undefined,
    });
  };

  const resetForm = () => {
    setStudentIdNumber("");
    setSelectedMood("");
    setNote("");
    setNeedsToTalk(false);
    setTalkAboutReason("");
    setSubmitted(false);
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <nav className="border-b border-border/50 bg-background/80 backdrop-blur-md sticky top-0 z-50">
          <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
            <img src={logoFull} alt="PRJUSD" className="h-10 object-contain" />
            <LanguageSelector lang={lang} setLang={setLang} label={t.language} />
          </div>
        </nav>
        <main className="flex-1 flex items-center justify-center p-4">
          <Card className="w-full max-w-md text-center">
            <CardContent className="pt-8 pb-8 space-y-4">
              <CheckCircle className="h-16 w-16 text-green-500 mx-auto" />
              <h2 className="text-2xl font-display font-bold" data-testid="text-success-title">{t.successTitle}</h2>
              <p className="text-muted-foreground" data-testid="text-success-message">{t.successMessage}</p>
              <Button onClick={resetForm} className="mt-4" data-testid="button-submit-another">
                {t.submitAnother}
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <nav className="border-b border-border/50 bg-background/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <img src={logoFull} alt="PRJUSD" className="h-10 object-contain" data-testid="img-logo" />
          <LanguageSelector lang={lang} setLang={setLang} label={t.language} />
        </div>
      </nav>

      <main className="flex-1 flex items-start justify-center p-4 pt-8">
        <Card className="w-full max-w-lg">
          <CardHeader className="text-center space-y-2">
            <CardTitle className="text-2xl font-display" data-testid="text-checkin-title">{t.title}</CardTitle>
            <p className="text-sm text-muted-foreground">{t.subtitle}</p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="student-id">{t.studentId}</Label>
              <Input
                id="student-id"
                value={studentIdNumber}
                onChange={(e) => setStudentIdNumber(e.target.value)}
                placeholder={t.studentIdPlaceholder}
                data-testid="input-student-id"
                className="text-lg"
              />
            </div>

            <div className="space-y-3">
              <Label>{t.howFeeling}</Label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {MOODS.map((mood) => {
                  const Icon = mood.icon;
                  const isSelected = selectedMood === mood.value;
                  const moodLabel = t[mood.value as keyof typeof t] || mood.value;
                  return (
                    <button
                      key={mood.value}
                      type="button"
                      data-testid={`mood-${mood.value}`}
                      onClick={() => setSelectedMood(mood.value)}
                      className={`
                        flex flex-col items-center gap-2 p-3 sm:p-4 rounded-md border-2 transition-all cursor-pointer
                        ${isSelected ? mood.selectedBg : `border-border ${mood.bgClass} hover-elevate`}
                      `}
                    >
                      <Icon className={`h-7 w-7 sm:h-8 sm:w-8 ${mood.color}`} />
                      <span className={`text-xs sm:text-sm font-medium ${isSelected ? mood.color : "text-muted-foreground"}`}>
                        {moodLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="note">{t.noteLabel}</Label>
              <Textarea
                id="note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.notePlaceholder}
                data-testid="input-note"
                rows={2}
              />
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setNeedsToTalk(!needsToTalk)}
                data-testid="button-need-to-talk"
                className={`
                  w-full flex items-center gap-3 p-4 rounded-md border-2 transition-all cursor-pointer text-left
                  ${needsToTalk
                    ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                    : "border-border hover-elevate"
                  }
                `}
              >
                <MessageSquare className={`h-5 w-5 flex-shrink-0 ${needsToTalk ? "text-primary" : "text-muted-foreground"}`} />
                <span className={`font-medium ${needsToTalk ? "text-primary" : "text-foreground"}`}>
                  {t.needToTalk}
                </span>
              </button>

              {needsToTalk && (
                <div className="space-y-2 pl-2 border-l-2 border-primary/30 ml-2">
                  <Label htmlFor="talk-reason" className="text-primary font-medium">{t.talkAboutLabel}</Label>
                  <Textarea
                    id="talk-reason"
                    value={talkAboutReason}
                    onChange={(e) => setTalkAboutReason(e.target.value)}
                    placeholder={t.talkAboutPlaceholder}
                    data-testid="input-talk-reason"
                    rows={3}
                    className="border-primary/30 focus-visible:ring-primary"
                  />
                </div>
              )}
            </div>

            <Button
              className="w-full"
              size="lg"
              onClick={handleSubmit}
              disabled={!studentIdNumber.trim() || !selectedMood || (needsToTalk && !talkAboutReason.trim()) || submitMutation.isPending}
              data-testid="button-submit-checkin"
            >
              {submitMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {t.submitting}
                </>
              ) : (
                <>
                  <Heart className="h-4 w-4 mr-2" />
                  {t.submit}
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

function LanguageSelector({ lang, setLang, label }: { lang: string; setLang: (lang: string) => void; label: string }) {
  const currentLang = LANGUAGES.find((l) => l.code === lang);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" data-testid="button-language">
          <Globe className="h-4 w-4 mr-2" />
          {currentLang?.nativeLabel || label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {LANGUAGES.map((l) => (
          <DropdownMenuItem
            key={l.code}
            onClick={() => setLang(l.code)}
            data-testid={`lang-${l.code}`}
          >
            <span className="font-medium">{l.nativeLabel}</span>
            {l.code !== "en" && (
              <span className="ml-2 text-muted-foreground text-xs">({l.label})</span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
