"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createRoom, joinRoom, listenRoom, saveRoomData } from "./room";

type Page = "home" | "love" | "chat" | "food" | "sport" | "calendar" | "memories" | "letters" | "reminders" | "settings";
type Who = "one" | "two";
type Message = { id: number; sender: Who; text: string; createdAt: string };
type Meal = { id: number; day: string; type: string; name: string; amount: string; calories: number; protein: number; carbs: number; fat: number };
type Exercise = { id: number; day: string; name: string; sets: number; reps: number; weight: number; completed: boolean };
type CalendarEvent = { id: number; date: string; title: string; note: string };
type Reminder = { id: number; title: string; date: string; completed: boolean };
type Memory = { id: number; title: string; date: string; note: string; image: string };
type Letter = { id: number; title: string; body: string; createdAt: string };
type AppData = {
  messages: Message[];
  meals: Meal[];
  exercises: Exercise[];
  events: CalendarEvent[];
  reminders: Reminder[];
  memories: Memory[];
  letters: Letter[];
  anniversary: string;
  partnerOne: string;
  partnerTwo: string;
};
type ListKey = "messages" | "meals" | "exercises" | "events" | "reminders" | "memories" | "letters";

const STORAGE_KEY = "bitanemmmm-complete-v1";
const ROOM_KEY = "bitanemmmm-room-id-v1";
const DAYS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
const MEAL_TYPES = ["Kahvaltı", "Öğle", "Akşam", "Ara öğün"];

const LOVE_MESSAGES = [
  "Sen benim en güzel tesadüfümsün. ❤️",
  "İyi ki hayatımdasın. Seninle her şey daha güzel.",
  "Her gün yeniden seni seçerdim.",
  "En sevdiğim yer, senin yanın.",
  "Birlikte biriktireceğimiz daha çok güzel anımız olsun.",
  "Gülüşün, günümün en güzel kısmı.",
  "Aynı takımdayız; her zaman birbirimizin yanındayız.",
];

const DEFAULT_DATA: AppData = {
  messages: [],
  meals: [
    { id: 1, day: "Pazartesi", type: "Kahvaltı", name: "Yumurta, peynir ve tam tahıllı ekmek", amount: "1 porsiyon", calories: 380, protein: 25, carbs: 30, fat: 17 },
    { id: 2, day: "Pazartesi", type: "Öğle", name: "Tavuk ve pilav", amount: "1 porsiyon", calories: 620, protein: 48, carbs: 68, fat: 15 },
    { id: 3, day: "Pazartesi", type: "Akşam", name: "Yoğurt ve sebze yemeği", amount: "1 porsiyon", calories: 350, protein: 20, carbs: 35, fat: 12 },
  ],
  exercises: [
    { id: 1, day: "Pazartesi", name: "Bench Press", sets: 3, reps: 10, weight: 40, completed: false },
    { id: 2, day: "Pazartesi", name: "Incline Dumbbell Press", sets: 3, reps: 12, weight: 15, completed: false },
    { id: 3, day: "Salı", name: "Lat Pulldown", sets: 3, reps: 12, weight: 35, completed: false },
  ],
  events: [],
  reminders: [],
  memories: [],
  letters: [],
  anniversary: "",
  partnerOne: "Tarık",
  partnerTwo: "Şeyma",
};

// Yedek dosyasında her listedeki öğelerin sahip olması gereken alanlar.
const REQUIRED_STRINGS: Record<ListKey, string[]> = {
  messages: ["sender", "text", "createdAt"],
  meals: ["day", "type", "name", "amount"],
  exercises: ["day", "name"],
  events: ["date", "title", "note"],
  reminders: ["title", "date"],
  memories: ["title", "date", "note", "image"],
  letters: ["title", "body", "createdAt"],
};
const REQUIRED_NUMBERS: Partial<Record<ListKey, string[]>> = {
  meals: ["calories", "protein", "carbs", "fat"],
  exercises: ["sets", "reps", "weight"],
};

function validateBackup(parsed: unknown): string | null {
  if (!parsed || typeof parsed !== "object") return "Yedek dosyasının biçimi tanınmadı.";
  const obj = parsed as Record<string, unknown>;
  for (const key of Object.keys(REQUIRED_STRINGS) as ListKey[]) {
    const list = obj[key];
    if (!Array.isArray(list)) return "Yedek dosyasının biçimi tanınmadı.";
    for (const item of list) {
      if (!item || typeof item !== "object") return `Yedekteki "${key}" kayıtları bozuk.`;
      const rec = item as Record<string, unknown>;
      if (typeof rec.id !== "number") return `Yedekteki "${key}" kayıtları bozuk.`;
      if (!REQUIRED_STRINGS[key].every((f) => typeof rec[f] === "string" || (key === "messages" && f === "sender"))) {
        return `Yedekteki "${key}" kayıtları bozuk.`;
      }
      if (!(REQUIRED_NUMBERS[key] ?? []).every((f) => typeof rec[f] === "number")) return `Yedekteki "${key}" kayıtları bozuk.`;
    }
  }
  return null;
}

function normalizeData(value: Partial<AppData>): AppData {
  const partnerOne = typeof value.partnerOne === "string" ? value.partnerOne : DEFAULT_DATA.partnerOne;
  const partnerTwo = typeof value.partnerTwo === "string" ? value.partnerTwo : DEFAULT_DATA.partnerTwo;

  // Eski sürümde gönderen isim olarak saklanıyordu; "one"/"two" biçimine çevir.
  const rawMessages = Array.isArray(value.messages) ? (value.messages as unknown as { id: number; sender: string; text: string; createdAt: string }[]) : DEFAULT_DATA.messages;
  const messages: Message[] = (rawMessages as { id: number; sender: string; text: string; createdAt: string }[]).map((m) => ({
    ...m,
    sender: m.sender === "one" || m.sender === "two" ? m.sender : m.sender === partnerTwo && m.sender !== partnerOne ? "two" : "one",
  }));

  return {
    messages,
    meals: Array.isArray(value.meals) ? value.meals : DEFAULT_DATA.meals,
    exercises: Array.isArray(value.exercises) ? value.exercises : DEFAULT_DATA.exercises,
    events: Array.isArray(value.events) ? value.events : DEFAULT_DATA.events,
    reminders: Array.isArray(value.reminders) ? value.reminders : DEFAULT_DATA.reminders,
    memories: Array.isArray(value.memories) ? value.memories : DEFAULT_DATA.memories,
    letters: Array.isArray(value.letters) ? value.letters : DEFAULT_DATA.letters,
    anniversary: typeof value.anniversary === "string" ? value.anniversary : DEFAULT_DATA.anniversary,
    partnerOne,
    partnerTwo,
  };
}

function localDateString(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function prettyDate(value: string) {
  if (!value) return "Tarih belirtilmedi";
  const parsed = new Date(`${value.slice(0, 10)}T12:00:00`);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
}

function prettyDateTime(value: string) {
  if (!value) return "Tarih belirtilmedi";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" });
}

function numberValue(value: string, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function makeId() {
  return Date.now() + Math.floor(Math.random() * 100000);
}

export default function Home() {
  const [page, setPage] = useState<Page>("home");
  const [data, setData] = useState<AppData>(DEFAULT_DATA);
  const [loaded, setLoaded] = useState(false);
  const [storageWarning, setStorageWarning] = useState("");
  const [loveIndex, setLoveIndex] = useState(0);
  const [roomId, setRoomId] = useState("");
  const [pairCode, setPairCode] = useState("");
  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [syncReady, setSyncReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState("Bağlantı kurulmadı");
  const [syncError, setSyncError] = useState("");
  const [syncBusy, setSyncBusy] = useState(false);
  const lastSyncedDataRef = useRef("");

  // Tarih tabanlı başlangıç değerleri yalnızca "loaded" olduktan sonra ekrana basıldığı için
  // sunucu/istemci uyuşmazlığı (hydration) oluşmaz.
  const initialDay = DAYS[(new Date().getDay() + 6) % 7];

  const [sender, setSender] = useState<Who>("one");
  const [messageDraft, setMessageDraft] = useState("");

  const [mealDay, setMealDay] = useState(initialDay);
  const [mealType, setMealType] = useState(MEAL_TYPES[0]);
  const [mealName, setMealName] = useState("");
  const [mealAmount, setMealAmount] = useState("1 porsiyon");
  const [mealCalories, setMealCalories] = useState("300");
  const [mealProtein, setMealProtein] = useState("20");
  const [mealCarbs, setMealCarbs] = useState("30");
  const [mealFat, setMealFat] = useState("10");
  const [foodFilterDay, setFoodFilterDay] = useState(initialDay);

  const [exerciseDay, setExerciseDay] = useState(initialDay);
  const [exerciseName, setExerciseName] = useState("");
  const [exerciseSets, setExerciseSets] = useState("3");
  const [exerciseReps, setExerciseReps] = useState("10");
  const [exerciseWeight, setExerciseWeight] = useState("0");
  const [sportFilterDay, setSportFilterDay] = useState(initialDay);

  const [viewMonth, setViewMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(() => localDateString(new Date()));
  const [eventTitle, setEventTitle] = useState("");
  const [eventNote, setEventNote] = useState("");

  const [reminderTitle, setReminderTitle] = useState("");
  const [reminderDate, setReminderDate] = useState("");

  const [memoryTitle, setMemoryTitle] = useState("");
  const [memoryDate, setMemoryDate] = useState(() => localDateString(new Date()));
  const [memoryNote, setMemoryNote] = useState("");
  const [memoryImage, setMemoryImage] = useState("");

  const [letterTitle, setLetterTitle] = useState("");
  const [letterBody, setLetterBody] = useState("");
  const [openLetterId, setOpenLetterId] = useState<number | null>(null);  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<AppData>;
        setData(normalizeData(parsed));
      }
      const savedRoom = localStorage.getItem(ROOM_KEY);
      if (savedRoom) setRoomId(savedRoom);
    } catch {
      setStorageWarning("Kayıtlı veriler okunamadı. Sayfa çalışmaya devam ediyor; eski yedeğini içe aktarabilirsin.");
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      setStorageWarning("");
    } catch {
      setStorageWarning("Tarayıcı depolama alanı dolmuş olabilir. Büyük fotoğrafları azalt veya dışa aktarıp yedek al.");
    }
  }, [data, loaded]);

  // Oda açıldığında veya bu cihaza ait eşleşme bulunduğunda ortak veriyi canlı dinle.
  useEffect(() => {
    if (!loaded || !roomId) return;
    setSyncReady(false);
    setSyncStatus("Ortak alan bağlanıyor…");
    setSyncError("");
    const unsubscribe = listenRoom(
      roomId,
      (remoteData) => {
        const normalized = normalizeData(remoteData as Partial<AppData>);
        const remoteJson = JSON.stringify(normalized);
        lastSyncedDataRef.current = remoteJson;
        setData((current) => JSON.stringify(current) === remoteJson ? current : normalized);
        setSyncReady(true);
        setSyncStatus("İki telefon bağlı · canlı eşitleme açık");
      },
      (error) => {
        setSyncStatus("Bağlantı hatası");
        setSyncError(error.message || "Ortak alana bağlanılamadı.");
      }
    );
    return () => unsubscribe();
  }, [loaded, roomId]);

  // Değişiklikleri kısa bir beklemeden sonra ortak alana kaydet.
  useEffect(() => {
    if (!loaded || !roomId || !syncReady) return;
    const timer = window.setTimeout(() => {
      const serialized = JSON.stringify(data);
      if (serialized === lastSyncedDataRef.current) return;
      const bytes = new Blob([serialized]).size;
      if (bytes > 850000) {
        setSyncError("Ortak kayıt boyutu çok büyük. Anı fotoğraflarını azaltmadan eşitleme yapılamıyor.");
        return;
      }
      saveRoomData(roomId, data)
        .then(() => {
          lastSyncedDataRef.current = serialized;
          setSyncError("");
        })
        .catch((error) => setSyncError(error instanceof Error ? error.message : "Ortak kayıt kaydedilemedi."));
    }, 450);
    return () => window.clearTimeout(timer);
  }, [data, loaded, roomId, syncReady]);

  const todayDay = DAYS[(new Date().getDay() + 6) % 7];
  const todayKey = localDateString(new Date());
  const dayMeals = data.meals.filter((m) => m.day === foodFilterDay);
  const dayCalories = dayMeals.reduce((sum, m) => sum + m.calories, 0);
  const dayProtein = dayMeals.reduce((sum, m) => sum + m.protein, 0);
  const dayCarbs = dayMeals.reduce((sum, m) => sum + m.carbs, 0);
  const dayFat = dayMeals.reduce((sum, m) => sum + m.fat, 0);
  const filteredExercises = data.exercises.filter((e) => e.day === sportFilterDay);
  const completedExerciseCount = data.exercises.filter((e) => e.completed).length;
  const sortedReminders = useMemo(() => [...data.reminders].sort((a, b) => a.date.localeCompare(b.date)), [data.reminders]);
  const selectedEvents = data.events.filter((e) => e.date === selectedDate);
  const nameOf = (who: Who) => (who === "one" ? data.partnerOne : data.partnerTwo);

  // Güncel state üzerinden çalışır; art arda işlemlerde kayıt kaybolmaz.
  function updateData<K extends keyof AppData>(key: K, value: AppData[K] | ((old: AppData[K]) => AppData[K])) {
    setData((old) => ({
      ...old,
      [key]: typeof value === "function" ? (value as (o: AppData[K]) => AppData[K])(old[key]) : value,
    }));
  }

  function removeItem(key: ListKey, id: number, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setData((old) => ({ ...old, [key]: (old[key] as { id: number }[]).filter((item) => item.id !== id) }) as AppData);
  }

  function toggleExercise(id: number, completed: boolean) {
    updateData("exercises", (old) => old.map((item) => (item.id === id ? { ...item, completed } : item)));
  }

  function toggleReminder(id: number, completed: boolean) {
    updateData("reminders", (old) => old.map((item) => (item.id === id ? { ...item, completed } : item)));
  }

  function resetWeek() {
    if (!window.confirm("Tüm hareketlerin tamamlandı işareti sıfırlansın mı?")) return;
    updateData("exercises", (old) => old.map((item) => ({ ...item, completed: false })));
  }

  function addMessage() {
    const text = messageDraft.trim();
    if (!text) return;
    const msg: Message = { id: makeId(), sender, text, createdAt: new Date().toISOString() };
    updateData("messages", (old) => [...old, msg]);
    setMessageDraft("");
  }

  function addMeal() {
    if (!mealName.trim()) return;
    const item: Meal = {
      id: makeId(), day: mealDay, type: mealType,
      name: mealName.trim(), amount: mealAmount.trim() || "Belirtilmedi",
      calories: numberValue(mealCalories), protein: numberValue(mealProtein),
      carbs: numberValue(mealCarbs), fat: numberValue(mealFat),
    };
    updateData("meals", (old) => [...old, item]);
    setMealName("");
  }

  function addExercise() {
    if (!exerciseName.trim()) return;
    const item: Exercise = {
      id: makeId(), day: exerciseDay, name: exerciseName.trim(),
      sets: Math.max(1, numberValue(exerciseSets, 1)),
      reps: Math.max(1, numberValue(exerciseReps, 1)),
      weight: numberValue(exerciseWeight), completed: false,
    };
    updateData("exercises", (old) => [...old, item]);
    setExerciseName("");
  }

  function addEvent() {
    if (!eventTitle.trim() || !selectedDate) return;
    const item: CalendarEvent = { id: makeId(), date: selectedDate, title: eventTitle.trim(), note: eventNote.trim() };
    updateData("events", (old) => [...old, item]);
    setEventTitle("");
    setEventNote("");
  }

  function addReminder() {
    if (!reminderTitle.trim() || !reminderDate) return;
    const item: Reminder = { id: makeId(), title: reminderTitle.trim(), date: reminderDate, completed: false };
    updateData("reminders", (old) => [...old, item]);
    setReminderTitle("");
    setReminderDate("");
  }

  async function compressPhoto(file: File): Promise<string> {
    if (!file.type.startsWith("image/")) throw new Error("Lütfen bir görsel dosyası seç.");
    const source = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Fotoğraf okunamadı."));
      reader.readAsDataURL(file);
    });
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Fotoğraf açılamadı."));
      img.src = source;
    });
    const maxSide = 1100;
    const ratio = Math.min(1, maxSide / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * ratio));
    canvas.height = Math.max(1, Math.round(image.height * ratio));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Fotoğraf işlenemedi.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.76);
  }

  async function onMemoryPhoto(file?: File) {
    if (!file) return;
    try {
      const result = await compressPhoto(file);
      setMemoryImage(result);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Fotoğraf yüklenemedi.");
    }
  }

  function addMemory() {
    if (!memoryTitle.trim()) return;
    const item: Memory = { id: makeId(), title: memoryTitle.trim(), date: memoryDate, note: memoryNote.trim(), image: memoryImage };
    updateData("memories", (old) => [...old, item]);
    setMemoryTitle("");
    setMemoryDate(todayKey);
    setMemoryNote("");
    setMemoryImage("");
  }

  function addLetter() {
    if (!letterTitle.trim() || !letterBody.trim()) return;
    const item: Letter = { id: makeId(), title: letterTitle.trim(), body: letterBody.trim(), createdAt: new Date().toISOString() };
    updateData("letters", (old) => [...old, item]);
    setLetterTitle("");
    setLetterBody("");
  }  async function handleCreateRoom() {
    if (syncBusy) return;
    setSyncBusy(true);
    setSyncError("");
    try {
      const created = await createRoom(data);
      localStorage.setItem(ROOM_KEY, created.roomId);
      setRoomId(created.roomId);
      setPairCode(created.code);
      setSyncStatus("Eşleşme kodu oluşturuldu");
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : "Ortak alan oluşturulamadı.");
    } finally {
      setSyncBusy(false);
    }
  }

  async function handleJoinRoom() {
    if (syncBusy) return;
    setSyncBusy(true);
    setSyncError("");
    try {
      const joined = await joinRoom(joinCodeInput);
      localStorage.setItem(ROOM_KEY, joined.roomId);
      setRoomId(joined.roomId);
      setPairCode("");
      setSyncStatus("Ortak alana katılındı; veriler yükleniyor…");
      setJoinCodeInput("");
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : "Eşleşme başarısız oldu.");
    } finally {
      setSyncBusy(false);
    }
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `bitanemmmm-yedek-${todayKey}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importBackup(file?: File) {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const problem = validateBackup(parsed);
      if (problem) throw new Error(problem);
      if (!window.confirm("Mevcut tüm kayıtların yerine yedekteki kayıtlar yüklenecek. Devam edilsin mi?")) return;
      setData(normalizeData(parsed as Partial<AppData>));
      alert("Yedek başarıyla içe aktarıldı.");
    } catch (error) {
      alert(error instanceof SyntaxError ? "Dosya geçerli bir JSON değil." : error instanceof Error ? error.message : "Yedek içe aktarılamadı.");
    }
  }

  function titleBlock(title: string, subtitle: string) {
    return <div className="section-heading"><h2>{title}</h2><p>{subtitle}</p></div>;
  }

  function inputField(label: string, value: string, setter: (value: string) => void, placeholder: string, type = "text") {
    return <label className="field"><span>{label}</span><input type={type} value={value} onChange={(e) => setter(e.target.value)} placeholder={placeholder} /></label>;
  }

  function daySelect(value: string, setter: (value: string) => void) {
    return <select className="control" value={value} onChange={(e) => setter(e.target.value)}>{DAYS.map((day) => <option key={day}>{day}</option>)}</select>;
  }

  const navItems: { id: Page; label: string; icon: string }[] = [
    { id: "home", label: "Ana Sayfa", icon: "⌂" },
    { id: "love", label: "Aşk", icon: "♡" },
    { id: "chat", label: "Sohbet", icon: "▤" },
    { id: "food", label: "Beslenme", icon: "✿" },
    { id: "sport", label: "Spor", icon: "＋" },
    { id: "calendar", label: "Takvim", icon: "▦" },
    { id: "memories", label: "Anılar", icon: "▧" },
    { id: "letters", label: "Mektuplar", icon: "✉" },
    { id: "reminders", label: "Hatırlatmalar", icon: "◷" },
    { id: "settings", label: "Ayarlar", icon: "⚙" },
  ];

  const monthDays = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0).getDate();
  const monthOffset = (new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1).getDay() + 6) % 7;

  const anniversaryDays = data.anniversary
    ? Math.floor((new Date(`${todayKey}T12:00:00`).getTime() - new Date(`${data.anniversary}T12:00:00`).getTime()) / 86400000)
    : null;

  return (
    <main className="app-shell">
      <header className="top">
        <div className="hero">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?w=1500&q=85" alt="Romantik gün batımında bir çift" />
          <div className="hero-copy"><strong>Bitanemmmm</strong><span>{data.partnerOne} ♡ {data.partnerTwo}</span></div>
        </div>
        <h1 className="brand">Bitanemmmm</h1>
        <p className="couple">{data.partnerOne.toUpperCase()} ♡ {data.partnerTwo.toUpperCase()}</p>
        <nav className="nav" aria-label="Ana menü">
          {navItems.map((item) => <button key={item.id} onClick={() => setPage(item.id)} aria-current={page === item.id ? "page" : undefined} className={`nav-button ${page === item.id ? "active" : ""}`}>{item.icon} {item.label}</button>)}
        </nav>
      </header>

      <section className="content">
        {!loaded && <div className="panel muted">Kayıtlı bilgiler yükleniyor…</div>}
        {storageWarning && <div className="warning">{storageWarning}</div>}

        {loaded && page === "home" && <>
          <div className="panel">
            <p style={{ color: "#ff9fc2", fontSize: 12, letterSpacing: 2, marginTop: 0 }}>BİRLİKTE GÜZEL</p>
            <h2 style={{ color: "#ff91ba", fontSize: 26, margin: "5px 0 10px" }}>Hoş geldiniz, {data.partnerOne} & {data.partnerTwo}</h2>
            <p className="muted">Bu alan sizin fotoğraflarınız, planlarınız, notlarınız ve güzel anılarınız için.</p>
            <div style={{ background: "#30202b", borderRadius: 14, padding: 16, marginTop: 15 }}>
              <span className="muted">Günün mesajı</span>
              <h3 style={{ color: "#ffd2e2", fontSize: 19, lineHeight: 1.45, margin: "8px 0 13px" }}>{LOVE_MESSAGES[loveIndex]}</h3>
              <button className="btn" onClick={() => setLoveIndex((loveIndex + 1) % LOVE_MESSAGES.length)}>Başka bir mesaj ♥</button>
            </div>
          </div>
          <div className="stat-grid">
            <div className="stat"><b>{data.memories.length}</b><span>Biriktirilen anı</span></div>
            <div className="stat"><b>{data.letters.length}</b><span>Saklanan mektup</span></div>
            <div className="stat"><b>{data.reminders.filter((r) => !r.completed).length}</b><span>Bekleyen hatırlatma</span></div>
            <div className="stat"><b>{data.events.length}</b><span>Takvim etkinliği</span></div>
          </div>
          <div className="grid" style={{ marginTop: 14 }}>
            {[
              ["♥", "Aşk köşesi", "Mesajlar ve fotoğraflar", "love"],
              ["▤", "Sohbet", "Bu cihazdaki mesajlar", "chat"],
              ["✿", "Beslenme", "Öğün ve makro takibi", "food"],
              ["＋", "Spor", "Antrenman ve ilerleme", "sport"],
              ["▦", "Takvim", "Özel günler ve planlar", "calendar"],
              ["▧", "Anılar", "Fotoğraflı anı defteri", "memories"],
              ["✉", "Mektuplar", "Birbirinize not bırakın", "letters"],
              ["◷", "Hatırlatmalar", "Önemli işleri takip edin", "reminders"],
            ].map(([icon, label, description, id]) => <button className="tile" key={id} onClick={() => setPage(id as Page)}><span className="tile-icon">{icon}</span><strong>{label}</strong><small>{description}</small></button>)}
          </div>
          <div className="panel" style={{ marginTop: 14 }}>
            <h3>Bugünün kısa özeti</h3>
            <p className="muted">{todayDay}: {data.meals.filter((m) => m.day === todayDay).length} öğün · {data.exercises.filter((e) => e.day === todayDay).length} egzersiz · {data.events.filter((e) => e.date === todayKey).length} etkinlik</p>
            <button className="btn secondary" onClick={() => setPage("settings")}>Uygulama ayarları ve yedekleme</button>
          </div>
        </>}

        {loaded && page === "love" && <>
          {titleBlock("Aşk köşemiz ♥", "Birbirinize güzel sözler, fotoğraflar ve küçük sürprizler.")}
          <div className="panel" style={{ padding: 0, overflow: "hidden" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="photo" style={{ height: 230, maxHeight: 230, borderRadius: 0, margin: 0 }} src="https://images.unsplash.com/photo-1518199266791-5375a83190b7?w=1200&q=85" alt="Romantik çiçekler" />
            <div style={{ padding: 18 }}>
              <span className="muted">SİZE ÖZEL MESAJ</span>
              <h2 style={{ color: "#ff9fc2", lineHeight: 1.45 }}>{LOVE_MESSAGES[loveIndex]}</h2>
              <button className="btn" onClick={() => setLoveIndex((loveIndex + 1) % LOVE_MESSAGES.length)}>Yeni mesaj göster</button>
            </div>
          </div>
          <div className="panel">
            <h3>Birlikte geçen zaman</h3>
            <label className="field"><span>Özel başlangıç tarihiniz</span><input type="date" value={data.anniversary} onChange={(e) => updateData("anniversary", e.target.value)} /></label>
            {anniversaryDays !== null && !Number.isNaN(anniversaryDays) && (
              <p style={{ color: "#ffafd0", fontSize: 22, fontWeight: 700 }}>
                {anniversaryDays > 0
                  ? `${anniversaryDays} gündür birlikte güzel anılar biriktiriyorsunuz.`
                  : anniversaryDays === 0
                    ? "Bugün sizin için çok özel bir gün. ♥"
                    : `Bu özel güne ${Math.abs(anniversaryDays)} gün var. ♥`}
              </p>
            )}
          </div>
          <div className="panel">
            <h3>Hızlı erişim</h3>
            <div className="row"><button className="btn secondary" onClick={() => setPage("memories")}>Fotoğraf albümümüz</button><button className="btn secondary" onClick={() => setPage("letters")}>Özel mektuplar</button></div>
          </div>
        </>}        {loaded && page === "chat" && <>
          {titleBlock("Sohbet", roomId ? "Mesajlarınız eşleşmiş telefonlarda ortak görünür." : "Mesajlar şu an bu cihazda saklanır; Ayarlar bölümünden telefonları eşleştirebilirsin.")}
          <div className="panel">
            <label className="field"><span>Mesajı kimin adına yazıyorsun?</span><select className="control" value={sender} onChange={(e) => setSender(e.target.value as Who)}><option value="one">{data.partnerOne}</option><option value="two">{data.partnerTwo}</option></select></label>
            <div className="chat-window">
              {data.messages.length === 0 && <div className="empty">Henüz mesaj yok. İlk mesajı sen gönder. ♥</div>}
              {data.messages.map((m) => <div key={m.id} className={`bubble ${m.sender === sender ? "mine" : ""}`}>
                <div className="bubble-name">{nameOf(m.sender)}</div><p className="bubble-text">{m.text}</p>
                <div className="between"><span className="bubble-time">{new Date(m.createdAt).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" })}</span><button className="btn small danger" onClick={() => removeItem("messages", m.id, "Bu mesaj silinsin mi?")}>Sil</button></div>
              </div>)}
            </div>
            <textarea className="text-area" value={messageDraft} onChange={(e) => setMessageDraft(e.target.value)} placeholder="Mesajını yaz…" />
            <div className="row" style={{ marginTop: 10 }}><button className="btn" onClick={addMessage}>Mesaj gönder ♥</button><button className="btn secondary" onClick={() => setMessageDraft((v) => v + " ❤️")}>Kalp ekle</button></div>
            <p className="muted" style={{ marginBottom: 0, marginTop: 13 }}>{roomId ? "Mesajlar ortak alana eşitlenir." : "İki telefon arasında mesajlaşmak için Ayarlar bölümünden eşleşme oluştur."}</p>
          </div>
        </>}

        {loaded && page === "food" && <>
          {titleBlock("Beslenme ve kalori", "Öğünlerini ekle; seçtiğin günün kalori ve makro toplamını gör.")}
          <div className="panel">
            <label className="field"><span>Hesaplamak istediğin gün</span>{daySelect(foodFilterDay, setFoodFilterDay)}</label>
            <div className="stat-grid">
              <div className="stat"><b>{dayCalories}</b><span>Kalori (kcal)</span></div>
              <div className="stat"><b>{dayProtein} g</b><span>Protein</span></div>
              <div className="stat"><b>{dayCarbs} g</b><span>Karbonhidrat</span></div>
              <div className="stat"><b>{dayFat} g</b><span>Yağ</span></div>
            </div>
          </div>
          <div className="panel">
            <h3>Yeni öğün ekle</h3>
            <label className="field"><span>Gün</span>{daySelect(mealDay, setMealDay)}</label>
            <label className="field"><span>Öğün türü</span><select className="control" value={mealType} onChange={(e) => setMealType(e.target.value)}>{MEAL_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
            {inputField("Yemek adı", mealName, setMealName, "Örn. Tavuk ve pilav")}
            {inputField("Miktar / porsiyon", mealAmount, setMealAmount, "Örn. 150 gram")}
            <div className="grid">
              {inputField("Kalori (kcal)", mealCalories, setMealCalories, "300", "number")}
              {inputField("Protein (g)", mealProtein, setMealProtein, "20", "number")}
              {inputField("Karbonhidrat (g)", mealCarbs, setMealCarbs, "30", "number")}
              {inputField("Yağ (g)", mealFat, setMealFat, "10", "number")}
            </div>
            <button className="btn" onClick={addMeal}>Öğünü kaydet</button>
          </div>
          <div className="panel">
            <h3>{foodFilterDay} öğünleri</h3>
            {dayMeals.length === 0 && <div className="empty">Bu gün için henüz öğün eklenmedi.</div>}
            {dayMeals.map((m) => <div className="list-item" key={m.id}>
              <div className="between"><span className="item-title">{m.name}</span><button className="btn small danger" onClick={() => removeItem("meals", m.id, "Bu öğün silinsin mi?")}>Sil</button></div>
              <div className="item-meta">{m.type} · {m.amount}<br />{m.calories} kcal · P {m.protein} g · K {m.carbs} g · Y {m.fat} g</div>
            </div>)}
          </div>
          <p className="muted">Besin değerlerini sen giriyorsun; bu sürüm otomatik bir besin veri tabanına bağlı değil. Sonuçlar girilen değerlere göre toplanır.</p>
        </>}

        {loaded && page === "sport" && <>
          {titleBlock("Spor ve antrenman", "Hareketlerini, setlerini ve antrenman ilerlemeni takip et.")}
          <div className="panel">
            <div className="between"><h3>Genel ilerleme</h3><strong style={{ color: "#ff9fc2" }}>{completedExerciseCount}/{data.exercises.length}</strong></div>
            <div className="progress"><span style={{ width: `${data.exercises.length ? completedExerciseCount / data.exercises.length * 100 : 0}%` }} /></div>
            <p className="muted">Tamamlanan hareket sayısı</p>
            <button className="btn secondary small" onClick={resetWeek}>Yeni hafta: işaretleri sıfırla</button>
          </div>
          <div className="panel">
            <h3>Egzersiz ekle</h3>
            <label className="field"><span>Antrenman günü</span>{daySelect(exerciseDay, setExerciseDay)}</label>
            {inputField("Hareket adı", exerciseName, setExerciseName, "Örn. Bench Press")}
            <div className="grid">
              {inputField("Set", exerciseSets, setExerciseSets, "3", "number")}
              {inputField("Tekrar", exerciseReps, setExerciseReps, "10", "number")}
              {inputField("Ağırlık (kg)", exerciseWeight, setExerciseWeight, "0", "number")}
            </div>
            <button className="btn" onClick={addExercise}>Hareket ekle</button>
          </div>
          <div className="panel">
            <label className="field"><span>Görüntülenecek gün</span>{daySelect(sportFilterDay, setSportFilterDay)}</label>
            {filteredExercises.length === 0 && <div className="empty">Bu gün için egzersiz eklenmedi.</div>}
            {filteredExercises.map((exercise) => <div className="list-item" key={exercise.id}>
              <div className="between"><label className="check-row"><input type="checkbox" checked={exercise.completed} onChange={(e) => toggleExercise(exercise.id, e.target.checked)} /><span className="item-title">{exercise.name}</span></label><button className="btn small danger" onClick={() => removeItem("exercises", exercise.id, "Bu hareket silinsin mi?")}>Sil</button></div>
              <div className="item-meta">{exercise.sets} set × {exercise.reps} tekrar · {exercise.weight} kg</div>
            </div>)}
          </div>
          <p className="muted">Antrenman planını kendi kondisyonuna ve sağlık durumuna göre düzenle. Buradaki liste profesyonel kişisel antrenör değerlendirmesi yerine geçmez.</p>
        </>}

        {loaded && page === "calendar" && <>
          {titleBlock("Ortak takvim", "Özel günleri seç, etkinlik ekle ve planlarını sakla.")}
          <div className="panel">
            <div className="between"><button className="btn secondary" onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1))}>‹ Önceki</button><strong style={{ color: "#ff9fc2", textTransform: "capitalize" }}>{viewMonth.toLocaleDateString("tr-TR", { month: "long", year: "numeric" })}</strong><button className="btn secondary" onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1))}>Sonraki ›</button></div>
            <div className="calendar-grid">
              {["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"].map((d) => <div className="calendar-day" key={d}>{d}</div>)}
              {Array.from({ length: monthOffset }, (_, index) => <span key={`empty-${index}`} />)}
              {Array.from({ length: monthDays }, (_, index) => {
                const date = `${viewMonth.getFullYear()}-${String(viewMonth.getMonth() + 1).padStart(2, "0")}-${String(index + 1).padStart(2, "0")}`;
                const hasEvent = data.events.some((event) => event.date === date);
                return <button key={date} className={`calendar-cell ${selectedDate === date ? "selected" : ""} ${hasEvent ? "has-event" : ""} ${date === todayKey ? "today" : ""}`} onClick={() => setSelectedDate(date)}>{index + 1}{hasEvent ? " ♥" : ""}</button>;
              })}
            </div>
          </div>
          <div className="panel">
            <h3>Etkinlik ekle</h3>
            <label className="field"><span>Seçilen tarih</span><input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} /></label>
            {inputField("Etkinlik başlığı", eventTitle, setEventTitle, "Örn. Yıl dönümümüz")}
            <label className="field"><span>Not (isteğe bağlı)</span><textarea className="text-area" value={eventNote} onChange={(e) => setEventNote(e.target.value)} placeholder="Etkinlik hakkında not…" /></label>
            <button className="btn" onClick={addEvent}>Etkinliği kaydet</button>
          </div>
          <div className="panel">
            <h3>{prettyDate(selectedDate)} etkinlikleri</h3>
            {selectedEvents.length === 0 && <div className="empty">Bu tarihte kayıtlı etkinlik yok.</div>}
            {selectedEvents.map((event) => <div className="list-item" key={event.id}><div className="between"><strong className="item-title">{event.title}</strong><button className="btn small danger" onClick={() => removeItem("events", event.id, "Bu etkinlik silinsin mi?")}>Sil</button></div>{event.note && <p className="muted">{event.note}</p>}</div>)}
          </div>
          {data.events.length > 0 && <div className="panel"><h3>Tüm etkinlikler</h3>{[...data.events].sort((a, b) => a.date.localeCompare(b.date)).map((event) => <div className="list-item" key={event.id}><strong>{event.title}</strong><div className="item-meta">{prettyDate(event.date)}</div></div>)}</div>}
        </>}

        {loaded && page === "memories" && <>
          {titleBlock("Anı albümümüz", "Fotoğraflarınızı ve birlikte yaşadığınız güzel anları saklayın.")}
          <div className="panel">
            <h3>Yeni anı oluştur</h3>
            {inputField("Anı başlığı", memoryTitle, setMemoryTitle, "Örn. İlk buluşmamız")}
            <label className="field"><span>Tarih</span><input type="date" value={memoryDate} onChange={(e) => setMemoryDate(e.target.value)} /></label>
            <label className="field"><span>Anı notu</span><textarea className="text-area" value={memoryNote} onChange={(e) => setMemoryNote(e.target.value)} placeholder="O günü hatırlatan küçük bir not…" /></label>
            <label className="field"><span>Fotoğraf seç (fotoğraf cihazda küçültülerek saklanır)</span><input type="file" accept="image/*" onChange={(e) => { const input = e.currentTarget; void onMemoryPhoto(input.files?.[0]).finally(() => { input.value = ""; }); }} /></label>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {memoryImage && <img className="photo" src={memoryImage} alt="Seçilen anı" />}
            <button className="btn" onClick={addMemory}>Anıyı kaydet</button>
          </div>
          {data.memories.length === 0 && <div className="panel empty">Henüz anı eklemediniz. İlk fotoğrafınızı burada saklayabilirsiniz.</div>}
          {[...data.memories].sort((a, b) => b.date.localeCompare(a.date)).map((memory) => <article className="panel" key={memory.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {memory.image && <img className="photo" src={memory.image} alt={memory.title} />}
            <div className="between"><h3 style={{ marginBottom: 5 }}>{memory.title}</h3><button className="btn small danger" onClick={() => removeItem("memories", memory.id, "Bu anı silinsin mi?")}>Sil</button></div>
            <div className="item-meta">{prettyDate(memory.date)}</div>
            {memory.note && <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>{memory.note}</p>}
          </article>)}
        </>}

        {loaded && page === "letters" && <>
          {titleBlock("Özel mektuplar", "Söylemek istediklerinizi küçük mektuplar olarak saklayın.")}
          <div className="panel">
            <h3>Yeni mektup yaz</h3>
            {inputField("Mektup başlığı", letterTitle, setLetterTitle, "Sana söylemek istediklerim")}
            <label className="field"><span>Mektup</span><textarea className="text-area" style={{ minHeight: 150 }} value={letterBody} onChange={(e) => setLetterBody(e.target.value)} placeholder={`Sevgili ${data.partnerTwo}…`} /></label>
            <button className="btn" onClick={addLetter}>Mektubu sakla</button>
          </div>
          {data.letters.length === 0 && <div className="panel empty">Henüz mektup yok.</div>}
          {[...data.letters].reverse().map((letter) => <article className="panel" key={letter.id}>
            <div className="between"><h3>{letter.title}</h3><button className="btn small danger" onClick={() => removeItem("letters", letter.id, "Bu mektup silinsin mi?")}>Sil</button></div>
            <p className="item-meta">{prettyDateTime(letter.createdAt)}</p>
            {openLetterId === letter.id ? <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.7 }}>{letter.body}</p> : <p className="muted">Mektubu okumak için aç.</p>}
            <button className="btn secondary small" onClick={() => setOpenLetterId(openLetterId === letter.id ? null : letter.id)}>{openLetterId === letter.id ? "Kapat" : "Mektubu oku"}</button>
          </article>)}
        </>}

        {loaded && page === "reminders" && <>
          {titleBlock("Hatırlatmalar", "Önemli işleri ve tarihleri takip edin.")}
          <div className="panel">
            <h3>Yeni hatırlatma</h3>
            {inputField("Hatırlatma başlığı", reminderTitle, setReminderTitle, "Örn. Şeyma'yı ara")}
            <label className="field"><span>Tarih ve saat</span><input type="datetime-local" value={reminderDate} onChange={(e) => setReminderDate(e.target.value)} /></label>
            <button className="btn" onClick={addReminder}>Hatırlatma ekle</button>
          </div>
          {sortedReminders.length === 0 && <div className="panel empty">Henüz hatırlatma eklenmedi.</div>}
          {sortedReminders.map((reminder) => {
            const due = new Date(reminder.date).getTime();
            const overdue = !reminder.completed && !Number.isNaN(due) && due < Date.now();
            return <div className="panel" key={reminder.id} style={{ opacity: reminder.completed ? .6 : 1 }}>
              <div className="between"><label className="check-row"><input type="checkbox" checked={reminder.completed} onChange={(e) => toggleReminder(reminder.id, e.target.checked)} /><strong style={{ textDecoration: reminder.completed ? "line-through" : "none", color: "#ffafd0" }}>{reminder.title}</strong>{overdue && <span className="late">Gecikti</span>}</label><button className="btn small danger" onClick={() => removeItem("reminders", reminder.id, "Bu hatırlatma silinsin mi?")}>Sil</button></div>
              <div className="item-meta">{prettyDateTime(reminder.date)}</div>
            </div>;
          })}
          <p className="muted">Bu sürüm hatırlatmaları uygulamada listeler. Uygulama kapalıyken bildirim göndermez; gerçek telefon bildirimi için ayrıca bildirim altyapısı gerekir.</p>
        </>}

        {loaded && page === "settings" && <>
          {titleBlock("Ayarlar ve yedekleme", "İsimleri düzenle, bilgilerini dışa aktar veya yedekten geri yükle.")}
          <div className="panel">
            <h3>İki telefonu eşleştir</h3>
            <p className="muted">Bir telefonda ortak alan oluştur. Oluşan 8 karakterli kodu diğer telefonda gir. Kod 24 saat geçerlidir ve yalnızca bir kez kullanılabilir.</p>
            <p style={{ color: "#ffafd0", fontWeight: 700 }}>{syncStatus}</p>
            {roomId ? <p className="muted">Bu cihaz ortak alana bağlı. Uygulamayı yeniden açtığında bağlantı otomatik kurulur.</p> : <button className="btn" onClick={handleCreateRoom} disabled={syncBusy}>{syncBusy ? "Hazırlanıyor…" : "Bu telefonda ortak alan oluştur"}</button>}
            {pairCode && <div className="panel" style={{ textAlign: "center", marginTop: 12, background: "#30202d" }}><span className="muted">Şeyma&apos;nın telefonuna bu kodu gir</span><div style={{ color: "#fff", fontSize: 30, fontWeight: 800, letterSpacing: 5, padding: 10 }}>{pairCode}</div><button className="btn secondary small" onClick={() => { void navigator.clipboard?.writeText(pairCode); }}>Kodu kopyala</button></div>}
            {!roomId && <><label className="field" style={{ marginTop: 15 }}><span>Diğer telefondaki eşleşme kodu</span><input value={joinCodeInput} onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, "").slice(0, 8))} placeholder="8 karakterli kod" maxLength={8} autoCapitalize="characters" /></label><button className="btn secondary" onClick={handleJoinRoom} disabled={syncBusy || joinCodeInput.length !== 8}>{syncBusy ? "Bağlanıyor…" : "Kodla ortak alana katıl"}</button></>}
            {syncError && <div className="warning" style={{ marginTop: 12 }}>{syncError}</div>}
          </div>
          <div className="panel">
            <h3>İsimler</h3>
            {inputField("Birinci isim", data.partnerOne, (value) => updateData("partnerOne", value), "Tarık")}
            {inputField("İkinci isim", data.partnerTwo, (value) => updateData("partnerTwo", value), "Şeyma")}
            <button className="btn secondary" onClick={() => { updateData("partnerOne", "Tarık"); updateData("partnerTwo", "Şeyma"); }}>Varsayılan isimleri kullan</button>
          </div>
          <div className="panel">
            <h3>Verilerini yedekle</h3>
            <p className="muted">Mesajlar, öğünler, spor kayıtları, takvim, anılar, mektuplar ve hatırlatmalar JSON dosyasına aktarılır.</p>
            <button className="btn" onClick={exportBackup}>Yedeği indir</button>
          </div>
          <div className="panel">
            <h3>Yedekten geri yükle</h3>
            <p className="muted">Daha önce bu uygulamadan indirdiğin JSON yedek dosyasını seç. Mevcut kayıtların yerine yedekteki kayıtlar yüklenir.</p>
            <label className="field"><span>Yedek dosyası</span><input type="file" accept="application/json,.json" onChange={(e) => { const input = e.currentTarget; void importBackup(input.files?.[0]).finally(() => { input.value = ""; }); }} /></label>
          </div>
          <div className="panel">
            <h3>Veri ve gizlilik bilgisi</h3>
            <p className="muted">Kayıtlar bu cihazda yedeklenir. Eşleşme kurulduğunda metin ve plan verileri Firebase üzerinden iki telefona eşitlenir. Tarayıcı verilerini temizlemeden önce yedek indir.</p>
            <p className="muted">Not: Anı fotoğrafları bu sürümde Firestore belge sınırını aşarsa eşitlenmez; fotoğraflar için ayrıca Firebase Storage bağlantısı kurulması gerekir.</p>
          </div>
          <div className="panel">
            <h3>İstatistikler</h3>
            <p className="muted">{data.messages.length} mesaj · {data.meals.length} öğün · {data.exercises.length} egzersiz · {data.events.length} etkinlik · {data.memories.length} anı · {data.letters.length} mektup · {data.reminders.length} hatırlatma</p>
          </div>
        </>}

        <footer className="footer"><strong style={{ color: "#ff9fc2", letterSpacing: 2 }}>BITANEMMMM</strong><p>{data.partnerOne} ♡ {data.partnerTwo}</p><span>Bu alan sizin küçük dünyanız.</span></footer>
      </section>
    </main>
  );
}