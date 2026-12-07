/* AfghanMedLink - Supabase Authentication
   Uses only the public publishable key. Never add a service_role/secret key here.
*/
(async function () {
  const SUPABASE_URL = "https://ctyxbdjfgahnlvsrfdgj.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_yHVWgl9mF98k-gL7v2uj0Q_ZZCqrwR_";

  function setAuthMessage(message) {
    const el = document.getElementById("authState");
    if (el) el.textContent = message;
  }

  function toastSafe(message) {
    if (typeof window.toast === "function") window.toast(message);
    else setAuthMessage(message);
  }

  function loadSupabaseLibrary() {
    return new Promise((resolve, reject) => {
      if (window.supabase?.createClient) return resolve();
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
      script.onload = resolve;
      script.onerror = () => reject(new Error("د Supabase کتابتون نه شو پورته کېدای. انټرنېټ وګورئ."));
      document.head.appendChild(script);
    });
  }

  try {
    await loadSupabaseLibrary();
    const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    window.afghanMedLinkSupabase = client;

    async function currentUserAndRole() {
      const { data: { session }, error } = await client.auth.getSession();
      if (error) throw error;
      if (!session) return { user: null, role: null };
      const { data: { user }, error: userError } = await client.auth.getUser();
      if (userError) throw userError;
      return { user, role: user?.app_metadata?.role || null };
    }

    window.signUp = async function () {
      const email = document.getElementById("email")?.value.trim();
      const password = document.getElementById("password")?.value;
      if (!email || !password) return toastSafe("برېښنالیک او پاسورډ ولیکئ.");
      if (password.length < 8) return toastSafe("پاسورډ لږ تر لږه ۸ توري ولري.");
      const { data, error } = await client.auth.signUp({
        email, password,
        options: { emailRedirectTo: window.location.origin + window.location.pathname }
      });
      if (error) return toastSafe("د حساب جوړولو ستونزه: " + error.message);
      if (data.session) {
        setAuthMessage("حساب جوړ شو او ننوتل ترسره شول. د مدیر صلاحیت یوازې د خوندي Admin رول له مخې ورکول کېږي.");
      } else {
        setAuthMessage("د ثبت غوښتنه واستول شوه. که Email confirmation فعاله وي، خپل ایمیل تایید کړئ.");
      }
    };

    window.signIn = async function () {
      const email = document.getElementById("email")?.value.trim();
      const password = document.getElementById("password")?.value;
      if (!email || !password) return toastSafe("برېښنالیک او پاسورډ ولیکئ.");
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) return toastSafe("ننوتل ناکام شول: " + error.message);
      const role = data.user?.app_metadata?.role || null;
      setAuthMessage(role === "admin"
        ? "بریالی ننوتل: د Admin حساب فعال دی."
        : "بریالی ننوتل؛ خو دا حساب د Admin صلاحیت نه لري. د درملتون/عرضه کوونکي رول لا جلا تنظیم ته اړتیا لري.");
      if (role === "admin") toastSafe("Admin ته ښه راغلاست!");
      else toastSafe("حساب ته ننوتل بریالي شول.");
    };

    window.signOut = async function () {
      const { error } = await client.auth.signOut();
      if (error) return toastSafe("وتل ناکام شول: " + error.message);
      setAuthMessage("له حسابه ووتلئ.");
      toastSafe("له حسابه ووتلئ.");
    };

    const originalView = window.view;
    window.view = async function (name) {
      if (name === "dashboard") {
        try {
          const { user, role } = await currentUserAndRole();
          if (!user) {
            setAuthMessage("د مدیریت لپاره لومړی Login وکړئ.");
            if (typeof originalView === "function") originalView("account");
            return;
          }
          if (role !== "admin") {
            setAuthMessage("دا برخه یوازې د تایید شوي Admin حساب لپاره ده.");
            if (typeof originalView === "function") originalView("account");
            return;
          }
        } catch (e) {
          setAuthMessage("د حساب د تایید ستونزه: " + e.message);
          if (typeof originalView === "function") originalView("account");
          return;
        }
      }
      if (typeof originalView === "function") originalView(name);
    };

    const { user, role } = await currentUserAndRole();
    if (user) {
      setAuthMessage(role === "admin"
        ? "ننوتلي یاست: " + user.email + " (Admin)"
        : "ننوتلي یاست: " + user.email + " (غیر Admin)");
    } else {
      setAuthMessage("لا ننوتلي نه یاست.");
    }

    client.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      setAuthMessage(u
        ? "ننوتلي یاست: " + u.email + (u.app_metadata?.role === "admin" ? " (Admin)" : "")
        : "لا ننوتلي نه یاست.");
    });
  } catch (error) {
    console.error(error);
    setAuthMessage("د Supabase نښلون ناکام شو: " + error.message);
  }
})();
