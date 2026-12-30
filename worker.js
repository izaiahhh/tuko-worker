const CONFIG = {
  siteName: "Tuko",
  siteTitle: "Tuko Staff Hub",
  siteDescription: "Your central hub for Tuko staff resources.",

  universeId: "10796308738",
  datastoreName: "TukoActivity",
  datastoreScope: "global",

  groupId: "1027613725",

  logo: "https://tr.rbxcdn.com/180DAY-4e842c10a3db14664b9f3d6f4bc3801c/512/512/Image/Png/noFilter",
  gameUrl: "https://www.roblox.com/games/95064879062878/Tuko-Hibachi",

  weeklyGoal: 0.5,
  historyWeeks: 4,

  oauth: {
    authorizeUrl: "https://apis.roblox.com/oauth/v1/authorize",
    tokenUrl: "https://apis.roblox.com/oauth/v1/token",
    userInfoUrl: "https://apis.roblox.com/oauth/v1/userinfo",
    scopes: "openid profile",
    sessionDuration: 604800,
    stateDuration: 600
  },

  theme: {
    pink: "#ed78b9",
    pinkDark: "#d94e9c",
    pinkSoft: "#ffe5f2",
    plum: "#76285f",
    muted: "#a8789e",
    background: "#fff3f9",
    border: "#fbd3e8",
    white: "#ffffff"
  }
};

const SHIFTS = [
  {
    id: "shift-one",
    day: 2,
    title: "Staff Shift",
    type: "General Shift",
    time: "6:00 PM",
    duration: "1 hour",
    location: "Tuko Hibachi Restaurant"
  },
  {
    id: "shift-two",
    day: 4,
    title: "Staff Shift",
    type: "General Shift",
    time: "7:00 PM",
    duration: "1 hour",
    location: "Tuko Hibachi Restaurant"
  },
  {
    id: "shift-three",
    day: 6,
    title: "Staff Shift",
    type: "General Shift",
    time: "3:00 PM",
    duration: "1 hour",
    location: "Tuko Hibachi Restaurant"
  }
];

const REQUIREMENTS = [
  {
    id: "default-1",
    ranks: ["All Ranks"],
    rank: "All Ranks",
    title: "Requirements 1",
    description: "Text goes here"
  },
  {
    id: "default-2",
    ranks: ["All Ranks"],
    rank: "All Ranks",
    title: "Requirements 2",
    description: "Text goes here"
  }
];

// --------------------------------------------------
// GENERAL HELPERS
// --------------------------------------------------

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers
    }
  });
}

function html(content, status = 200) {
  return new Response(content, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Frame-Options": "DENY"
    }
  });
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function safeScriptJSON(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

function timestamp() {
  return Math.floor(Date.now() / 1000);
}

function formatPlaytime(seconds) {
  seconds = Math.max(0, Number(seconds) || 0);

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (!hours) return `${minutes}m`;
  if (!minutes) return `${hours}h`;

  return `${hours}h ${minutes}m`;
}

function getWeekId(date = new Date()) {
  return Math.floor(
    (Math.floor(date.getTime() / 1000) - 259140) / 604800
  );
}

function getShiftDate(day) {
  const now = new Date();
  const date = new Date(now);
  let difference = day - date.getDay();

  if (difference < 0) difference += 7;

  date.setDate(date.getDate() + difference);

  return date.toISOString().slice(0, 10);
}

function getCookie(request, name) {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(
    new RegExp("(?:^|;\\s*)" + name + "=([^;]*)")
  );

  return match ? decodeURIComponent(match[1]) : null;
}

function base64url(bytes) {
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

function randomString(length = 64) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return base64url(bytes);
}

async function sha256(value) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value)
  );

  return base64url(new Uint8Array(digest));
}

async function readJSON(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function errorResponse(message, status = 400) {
  return json({ success: false, message }, status);
}

function normaliseRequirement(item) {
  const ranks = Array.isArray(item.ranks)
    ? item.ranks.map(String).filter(Boolean)
    : [String(item.rank || "All Ranks")];

  return {
    ...item,
    ranks,
    rank: ranks.includes("All Ranks")
      ? "All Ranks"
      : ranks.join(", ")
  };
}

// --------------------------------------------------
// ROBLOX GROUP INFORMATION
// --------------------------------------------------

async function getRobloxGroupRoles() {
  const response = await fetch(
    `https://groups.roblox.com/v1/groups/${CONFIG.groupId}/roles`
  );

  const result = await response.json();

  if (!response.ok || !Array.isArray(result.roles)) {
    throw new Error("Unable to retrieve Tuko group ranks.");
  }

  return result.roles.map(role => ({
    id: String(role.id),
    name: String(role.name),
    rank: Number(role.rank)
  }));
}

async function getUserGroupRoles(userId) {
  const response = await fetch(
    `https://groups.roblox.com/v1/users/${encodeURIComponent(userId)}/groups/roles`
  );

  const result = await response.json();

  if (!response.ok || !Array.isArray(result.data)) {
    throw new Error("Unable to verify your Tuko group membership.");
  }

  const group = result.data.find(
    item => String(item.group?.id) === CONFIG.groupId
  );

  if (!group) {
    return {
      member: false,
      roleName: null,
      roleId: null,
      rank: 0
    };
  }

  return {
    member: true,
    roleName: String(group.role?.name || "Member"),
    roleId: String(group.role?.id || ""),
    rank: Number(group.role?.rank || 0)
  };
}

async function lookupRobloxUsername(username) {
  const response = await fetch(
    "https://users.roblox.com/v1/usernames/users",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        usernames: [username],
        excludeBannedUsers: true
      })
    }
  );

  const result = await response.json();

  if (!response.ok || !Array.isArray(result.data)) {
    throw new Error("Unable to look up that Roblox username.");
  }

  const account = result.data[0];

  if (!account) return null;

  return {
    userId: String(account.id),
    username: String(account.name),
    displayName: String(account.displayName || account.name)
  };
}

// --------------------------------------------------
// ADMIN CONTENT STORAGE
// --------------------------------------------------

async function getAdminContent(env) {
  if (!env.SHIFT_DATA) {
    throw new Error("SHIFT_DATA KV binding is missing.");
  }

  const stored = await env.SHIFT_DATA.get("admin:content", "json");

  if (!stored || typeof stored !== "object") {
    return {
      requirements: REQUIREMENTS,
      announcements: []
    };
  }

  return {
    requirements: Array.isArray(stored.requirements)
      ? stored.requirements.map(normaliseRequirement)
      : REQUIREMENTS,

    announcements: Array.isArray(stored.announcements)
      ? stored.announcements
      : []
  };
}

async function saveAdminContent(env, content) {
  if (!env.SHIFT_DATA) {
    throw new Error("SHIFT_DATA KV binding is missing.");
  }

  await env.SHIFT_DATA.put(
    "admin:content",
    JSON.stringify(content)
  );
}

async function handlePublicContent(request, env) {
  if (request.method !== "GET") {
    return errorResponse("Method not allowed.", 405);
  }

  const user = await getCurrentUser(request, env);

  if (!user) {
    return errorResponse("Please log in first.", 401);
  }

  try {
    const [content, group] = await Promise.all([
      getAdminContent(env),
      getUserGroupRoles(user.userId)
    ]);

    const userRankNames = group.member
      ? [group.roleName]
      : [];

    const requirements = content.requirements
      .map(normaliseRequirement)
      .filter(item => {
        if (item.ranks.includes("All Ranks")) return true;

        return item.ranks.some(rank =>
          userRankNames.some(
            userRank => userRank.toLowerCase() === rank.toLowerCase()
          )
        );
      });

    return json({
      success: true,
      requirements,
      announcements: content.announcements,
      group: {
        member: group.member,
        roleName: group.roleName
      }
    });

  } catch (error) {
    console.error("[TUKO PUBLIC CONTENT]", error);
    return errorResponse(
      "Unable to load staff information.",
      500
    );
  }
}

// --------------------------------------------------
// ADMIN API
// --------------------------------------------------

async function handleAdminContent(request, env) {
  if (request.method === "GET") {
    try {
      const content = await getAdminContent(env);

      return json({
        success: true,
        requirements: content.requirements,
        announcements: content.announcements
      });

    } catch (error) {
      console.error("[TUKO ADMIN GET]", error);
      return errorResponse("Unable to load admin information.", 500);
    }
  }

  if (request.method !== "POST") {
    return errorResponse("Method not allowed.", 405);
  }

  const body = await readJSON(request);

  if (!body || typeof body !== "object") {
    return errorResponse("Invalid request.", 400);
  }

  try {
    const content = await getAdminContent(env);

    if (body.type === "requirement" && body.action === "save") {
      const ranks = Array.isArray(body.ranks)
        ? body.ranks.map(value => String(value).trim()).filter(Boolean)
        : [String(body.rank || "").trim()];

      const title = String(body.title || "").trim();
      const description = String(body.description || "").trim();

      if (!ranks.length || !title || !description) {
        return errorResponse("Please complete every requirement field.");
      }

      if (
        ranks.length > 50 ||
        ranks.some(rank => rank.length > 100) ||
        title.length > 100 ||
        description.length > 2000
      ) {
        return errorResponse("One or more fields are too long.");
      }

      let validRoles;

      try {
        validRoles = await getRobloxGroupRoles();
      } catch (error) {
        console.error("[TUKO ROLE VALIDATION]", error);
        return errorResponse(
          "Unable to verify the selected Roblox group ranks.",
          502
        );
      }

      const validNames = new Set([
        "All Ranks",
        ...validRoles.map(role => role.name)
      ]);

      if (ranks.some(rank => !validNames.has(rank))) {
        return errorResponse("One or more selected ranks are invalid.");
      }

      const id = body.id
        ? String(body.id)
        : randomString(12);

      const requirement = normaliseRequirement({
        id,
        ranks,
        title,
        description,
        updatedAt: timestamp()
      });

      const index = content.requirements.findIndex(
        item => item.id === id
      );

      if (index >= 0) {
        content.requirements[index] = requirement;
      } else {
        content.requirements.push(requirement);
      }

      await saveAdminContent(env, content);

      return json({
        success: true,
        message: "Requirement saved.",
        requirement
      });
    }

    if (body.type === "requirement" && body.action === "delete") {
      const id = String(body.id || "");

      const updated = content.requirements.filter(
        item => item.id !== id
      );

      if (updated.length === content.requirements.length) {
        return errorResponse("Requirement not found.", 404);
      }

      content.requirements = updated;
      await saveAdminContent(env, content);

      return json({
        success: true,
        message: "Requirement deleted."
      });
    }

    if (body.type === "announcement" && body.action === "save") {
      const title = String(body.title || "").trim();
      const message = String(body.message || "").trim();

      if (!title || !message) {
        return errorResponse("Please complete the announcement fields.");
      }

      if (title.length > 120 || message.length > 3000) {
        return errorResponse("One or more fields are too long.");
      }

      const publisher = await getCurrentUser(request, env);

if (!publisher) {
  return errorResponse("Please log in first.", 401);
}

const announcement = {
  id: randomString(12),
  title,
  message,
  createdAt: timestamp(),
  author: {
    userId: String(publisher.userId || ""),
    username: String(publisher.username || "Roblox User"),
    displayName: String(
      publisher.displayName || publisher.username || "Roblox User"
    ),
    picture: String(publisher.picture || "")
  }
};

      content.announcements.unshift(announcement);
      await saveAdminContent(env, content);

      return json({
        success: true,
        message: "Announcement published.",
        announcement
      });
    }

    if (body.type === "announcement" && body.action === "delete") {
      const id = String(body.id || "");

      const updated = content.announcements.filter(
        item => item.id !== id
      );

      if (updated.length === content.announcements.length) {
        return errorResponse("Announcement not found.", 404);
      }

      content.announcements = updated;
      await saveAdminContent(env, content);

      return json({
        success: true,
        message: "Announcement deleted."
      });
    }

    return errorResponse("Unknown admin action.", 400);

  } catch (error) {
    console.error("[TUKO ADMIN API]", error);
    return errorResponse("Unable to save your changes.", 500);
  }
}

// --------------------------------------------------
// GROUP ROLES API
// --------------------------------------------------

async function handleGroupRoles(request) {
  if (request.method !== "GET") {
    return errorResponse("Method not allowed.", 405);
  }

  try {
    const roles = await getRobloxGroupRoles();

    return json({
      success: true,
      roles
    });

  } catch (error) {
    console.error("[TUKO GROUP ROLES]", error);
    return errorResponse("Unable to load Roblox group ranks.", 502);
  }
}

// --------------------------------------------------
// OAUTH SESSION
// --------------------------------------------------

async function getCurrentUser(request, env) {
  if (!env.SESSIONS) {
    throw new Error("SESSIONS KV binding is missing.");
  }

  const sessionId = getCookie(request, "tuko_session");

  if (!sessionId) return null;

  const session = await env.SESSIONS.get(
    `session:${sessionId}`,
    "json"
  );

  if (!session) return null;

  if (session.expiresAt <= timestamp()) {
    await env.SESSIONS.delete(`session:${sessionId}`);
    return null;
  }

  return session.user;
}

async function handleLogin(request, env) {
  if (!env.ROBLOX_CLIENT_ID || !env.ROBLOX_REDIRECT_URI) {
    return errorResponse("Roblox OAuth configuration is missing.", 500);
  }

  if (!env.SESSIONS) {
    return errorResponse("SESSIONS KV binding is missing.", 500);
  }

  const state = randomString(32);
  const verifier = randomString(64);
  const challenge = await sha256(verifier);

  await env.SESSIONS.put(
    `oauth:${state}`,
    JSON.stringify({
      verifier,
      createdAt: timestamp()
    }),
    { expirationTtl: CONFIG.oauth.stateDuration }
  );

  const authorize = new URL(CONFIG.oauth.authorizeUrl);

  authorize.searchParams.set("client_id", env.ROBLOX_CLIENT_ID);
  authorize.searchParams.set("redirect_uri", env.ROBLOX_REDIRECT_URI);
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("scope", CONFIG.oauth.scopes);
  authorize.searchParams.set("state", state);
  authorize.searchParams.set("code_challenge", challenge);
  authorize.searchParams.set("code_challenge_method", "S256");

  return Response.redirect(authorize.toString(), 302);
}

async function handleCallback(request, env) {
  const url = new URL(request.url);

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  if (!code || !state) {
    return html(
      "<h1>Login failed</h1><p>Missing OAuth information. Please try again.</p>",
      400
    );
  }

  const stateKey = `oauth:${state}`;
  const savedState = await env.SESSIONS.get(stateKey, "json");

  if (
    !savedState ||
    timestamp() - savedState.createdAt > CONFIG.oauth.stateDuration
  ) {
    return html(
      "<h1>Login expired</h1><p>Please return to Tuko and try again.</p>",
      400
    );
  }

  await env.SESSIONS.delete(stateKey);

  const tokenResponse = await fetch(CONFIG.oauth.tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Accept": "application/json"
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: env.ROBLOX_REDIRECT_URI,
      client_id: env.ROBLOX_CLIENT_ID,
      client_secret: env.ROBLOX_CLIENT_SECRET,
      code_verifier: savedState.verifier
    })
  });

  const tokenData = await tokenResponse.json();

  if (!tokenResponse.ok || !tokenData.access_token) {
    console.error("[TUKO OAUTH TOKEN]", tokenData);

    return html(
      "<h1>Login failed</h1><p>Roblox could not complete your login. Please try again.</p>",
      502
    );
  }

  const profileResponse = await fetch(CONFIG.oauth.userInfoUrl, {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: "application/json"
    }
  });

  const profile = await profileResponse.json();

  if (!profileResponse.ok || !profile.sub) {
    console.error("[TUKO OAUTH PROFILE]", profile);

    return html(
      "<h1>Login failed</h1><p>We couldn't retrieve your Roblox profile.</p>",
      502
    );
  }

  const loginQuotes = [
    "Great things are done by a series of small things brought together.",
    "Alone we can do so little; together we can do so much.",
    "The secret of getting ahead is getting started.",
    "Success is the sum of small efforts, repeated day in and day out.",
    "Kindness is a language everyone understands.",
    "Teamwork makes the dream work.",
    "Make today count, one moment at a time.",
    "A little progress each day adds up to big results.",
    "Your attitude determines your direction.",
    "The best way to find yourself is to lose yourself in the service of others.",
    "Great teams are built on trust, respect, and showing up.",
    "Bring your best energy, and make someone else's day brighter."
  ];

  const user = {
    userId: String(profile.sub),
    username:
      profile.preferred_username ||
      profile.name ||
      "Roblox User",
    displayName:
      profile.name ||
      profile.preferred_username ||
      "Roblox User",
    picture: profile.picture || "",
    profile: profile.profile || "",
    loginQuote: loginQuotes[Math.floor(Math.random() * loginQuotes.length)]
  };

  const sessionId = randomString(48);

  await env.SESSIONS.put(
    `session:${sessionId}`,
    JSON.stringify({
      user,
      createdAt: timestamp(),
      expiresAt: timestamp() + CONFIG.oauth.sessionDuration
    }),
    { expirationTtl: CONFIG.oauth.sessionDuration }
  );

  return new Response(null, {
    status: 302,
    headers: {
      Location: "/",
      "Set-Cookie":
        `tuko_session=${encodeURIComponent(sessionId)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${CONFIG.oauth.sessionDuration}`,
      "Cache-Control": "no-store"
    }
  });
}

async function handleLogout(request, env) {
  const sessionId = getCookie(request, "tuko_session");

  if (sessionId && env.SESSIONS) {
    await env.SESSIONS.delete(`session:${sessionId}`);
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: "/login",
      "Set-Cookie":
        "tuko_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0",
      "Cache-Control": "no-store"
    }
  });
}

// --------------------------------------------------
// ROBLOX OPEN CLOUD ACTIVITY
// --------------------------------------------------

async function getActivity(env, userId) {
  if (!env.ROBLOX_API_KEY) {
    throw new Error("ROBLOX_API_KEY secret is missing.");
  }

  if (!userId) {
    throw new Error("A Roblox user ID is required.");
  }

  const key = encodeURIComponent(String(userId));
  const datastore = encodeURIComponent(CONFIG.datastoreName);
  const scope = encodeURIComponent(CONFIG.datastoreScope);

  const endpoint =
    `https://apis.roblox.com/cloud/v2/universes/${CONFIG.universeId}` +
    `/data-stores/${datastore}/scopes/${scope}/entries/${key}`;

  const response = await fetch(endpoint, {
    headers: {
      "x-api-key": env.ROBLOX_API_KEY
    }
  });

  if (response.status === 404) {
    return {
      weeks: {},
      totalSeconds: 0,
      weeklySeconds: 0
    };
  }

  const result = await response.json();

  if (!response.ok) {
    console.error("[TUKO OPEN CLOUD]", result);
    throw new Error("Unable to retrieve Roblox activity.");
  }

  let value = result.value ?? {};

  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      value = {};
    }
  }

  const rawWeeks =
    value.weeks && typeof value.weeks === "object"
      ? value.weeks
      : {};

  const currentWeek = getWeekId();
  const weeks = {};

  for (const [weekId, seconds] of Object.entries(rawWeeks)) {
    const id = Number(weekId);

    if (
      Number.isInteger(id) &&
      id >= currentWeek - (CONFIG.historyWeeks - 1) &&
      id <= currentWeek
    ) {
      weeks[String(id)] = Math.max(0, Number(seconds) || 0);
    }
  }

  const weeklySeconds =
    Number(weeks[String(currentWeek)]) || 0;

  const totalSeconds = Object.values(weeks).reduce(
    (total, seconds) => total + seconds,
    0
  );

  return {
    weeks,
    totalSeconds,
    weeklySeconds
  };
}

async function handleDashboard(request, env) {
  if (request.method !== "GET") {
    return errorResponse("Method not allowed.", 405);
  }

  const user = await getCurrentUser(request, env);

  if (!user) {
    return errorResponse("Please log in first.", 401);
  }

  try {
    const activity = await getActivity(env, user.userId);

    return json({
      success: true,
      user,
      activity: {
        weeklySeconds: activity.weeklySeconds,
        totalSeconds: activity.totalSeconds,
        weeklyFormatted: formatPlaytime(activity.weeklySeconds),
        totalFormatted: formatPlaytime(activity.totalSeconds),
        weeklyGoal: CONFIG.weeklyGoal,
        progress: Math.min(
          100,
          Math.round(
            (activity.weeklySeconds / (CONFIG.weeklyGoal * 3600)) * 100
          )
        ),
        weeks: activity.weeks
      }
    });

  } catch (error) {
    console.error("[TUKO DASHBOARD]", error);
    return errorResponse("Unable to load your activity right now.", 502);
  }
}

// --------------------------------------------------
// KV SHIFT STORAGE
// --------------------------------------------------

// Each shift has its own KV key. This keeps shift bookings separate
// from admin:content, which is stored in the same SHIFT_DATA namespace.
function getShiftStorageKey(shiftId) {
  return `shift:${String(shiftId)}`;
}

async function getShiftState(env, shiftId) {
  if (!env.SHIFT_DATA) {
    throw new Error("SHIFT_DATA KV binding is missing.");
  }

  const stored = await env.SHIFT_DATA.get(
    getShiftStorageKey(shiftId),
    "json"
  );

  if (!stored || typeof stored !== "object") {
    return {
      claim: null,
      attendees: []
    };
  }

  return {
    claim: stored.claim || null,
    attendees: Array.isArray(stored.attendees)
      ? stored.attendees
      : []
  };
}

async function saveShiftState(env, shiftId, state) {
  if (!env.SHIFT_DATA) {
    throw new Error("SHIFT_DATA KV binding is missing.");
  }

  await env.SHIFT_DATA.put(
    getShiftStorageKey(shiftId),
    JSON.stringify({
      claim: state.claim || null,
      attendees: Array.isArray(state.attendees)
        ? state.attendees
        : [],
      updatedAt: timestamp()
    })
  );
}

// This helper preserves the existing shift API handlers while replacing
// the Durable Object storage with the existing SHIFT_DATA KV namespace.
async function shiftCoordinatorRequest(env, shiftId, path, body = null) {
  if (!env.SHIFT_DATA) {
    throw new Error("SHIFT_DATA KV binding is missing.");
  }

  if (path === "/state") {
    return json({
      success: true,
      state: await getShiftState(env, shiftId)
    });
  }

  if (!body || typeof body !== "object") {
    return errorResponse("Invalid request.", 400);
  }

  const state = await getShiftState(env, shiftId);

  // CLAIM SHIFT
  if (path === "/claim") {
    if (state.claim) {
      return errorResponse(
        "This shift has already been claimed.",
        409
      );
    }

    state.claim = {
      userId: String(body.userId),
      username: String(body.username),
      claimedAt: timestamp()
    };

    state.attendees = [];
    await saveShiftState(env, shiftId, state);

    return json({
      success: true,
      state
    });
  }

  // CANCEL SHIFT
  if (path === "/cancel") {
    if (!state.claim) {
      return errorResponse("This shift is not claimed.", 404);
    }

    if (state.claim.userId !== String(body.userId)) {
      return errorResponse(
        "Only the host can cancel this shift.",
        403
      );
    }

    state.claim = null;
    state.attendees = [];
    await saveShiftState(env, shiftId, state);

    return json({
      success: true,
      state
    });
  }

  // ADD ATTENDEE
  if (path === "/attendees/add") {
    if (!state.claim) {
      return errorResponse("This shift has not been claimed.", 409);
    }

    if (state.claim.userId !== String(body.hostId)) {
      return errorResponse(
        "Only the host can manage attendees.",
        403
      );
    }

    const attendeeId = String(body.userId);

    if (attendeeId === state.claim.userId) {
      return errorResponse("The host is already assigned to this shift.");
    }

    if (state.attendees.some(item => item.userId === attendeeId)) {
      return errorResponse("This user is already an attendee.");
    }

    state.attendees.push({
      userId: attendeeId,
      username: String(body.username),
      displayName: String(body.displayName || body.username),
      addedAt: timestamp(),
      status: "Pending"
    });

    await saveShiftState(env, shiftId, state);

    return json({
      success: true,
      state
    });
  }

  // REMOVE ATTENDEE
  if (path === "/attendees/remove") {
    if (!state.claim) {
      return errorResponse("This shift has not been claimed.", 409);
    }

    if (state.claim.userId !== String(body.hostId)) {
      return errorResponse(
        "Only the host can manage attendees.",
        403
      );
    }

    const before = state.attendees.length;

    state.attendees = state.attendees.filter(
      item => item.userId !== String(body.userId)
    );

    if (state.attendees.length === before) {
      return errorResponse("Attendee not found.", 404);
    }

    await saveShiftState(env, shiftId, state);

    return json({
      success: true,
      state
    });
  }

  // UPDATE ATTENDANCE
  if (path === "/attendees/attendance") {
    if (!state.claim) {
      return errorResponse("This shift has not been claimed.", 409);
    }

    if (state.claim.userId !== String(body.hostId)) {
      return errorResponse(
        "Only the host can manage attendance.",
        403
      );
    }

    const allowedStatuses = [
      "Pending",
      "Attended",
      "Absent",
      "Excused"
    ];

    if (!allowedStatuses.includes(body.status)) {
      return errorResponse("Invalid attendance status.");
    }

    const attendee = state.attendees.find(
      item => item.userId === String(body.userId)
    );

    if (!attendee) {
      return errorResponse("Attendee not found.", 404);
    }

    attendee.status = body.status;
    attendee.updatedAt = timestamp();

    await saveShiftState(env, shiftId, state);

    return json({
      success: true,
      state
    });
  }

  return errorResponse("Shift action not found.", 404);
}

// --------------------------------------------------
// SHIFT API
// --------------------------------------------------

async function handleGetShifts(request, env) {
  if (request.method !== "GET") {
    return errorResponse("Method not allowed.", 405);
  }

  const user = await getCurrentUser(request, env);

  if (!user) {
    return errorResponse("Please log in first.", 401);
  }

  try {
    const shifts = await Promise.all(
      SHIFTS.map(async shift => {
        const state = await getShiftState(env, shift.id);
        const claim = state.claim;

        return {
          id: shift.id,
          title: shift.title,
          type: shift.type,
          date: getShiftDate(shift.day),
          time: shift.time,
          duration: shift.duration,
          location: shift.location,

          claimed: Boolean(claim),
          claimedByMe: Boolean(
            claim && claim.userId === user.userId
          ),

          claimantUsername: claim?.username || null,
          host: claim || null,
          claimedAt: claim?.claimedAt || null,

          attendees: state.attendees || []
        };
      })
    );

    return json({
      success: true,
      shifts
    });

  } catch (error) {
    console.error("[TUKO SHIFTS]", error);
    return errorResponse("Unable to retrieve shifts.", 502);
  }
}

async function handleClaimShift(request, env) {
  if (request.method !== "POST") {
    return errorResponse("Method not allowed.", 405);
  }

  const user = await getCurrentUser(request, env);

  if (!user) {
    return errorResponse("Please log in first.", 401);
  }

  const body = await readJSON(request);

  if (!body || typeof body.shiftId !== "string") {
    return errorResponse("Invalid shift request.", 400);
  }

  const shift = SHIFTS.find(item => item.id === body.shiftId);

  if (!shift) {
    return errorResponse("Shift not found.", 404);
  }

  try {
    const response = await shiftCoordinatorRequest(
      env,
      shift.id,
      "/claim",
      {
        userId: user.userId,
        username: user.username
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return errorResponse(
        result.message || "Unable to claim this shift.",
        response.status
      );
    }

    return json({
      success: true,
      message: "Shift successfully claimed.",
      shiftId: shift.id,
      state: result.state
    });

  } catch (error) {
    console.error("[TUKO CLAIM SHIFT]", error);
    return errorResponse("Unable to claim this shift.", 502);
  }
}

async function handleCancelShift(request, env) {
  if (request.method !== "POST") {
    return errorResponse("Method not allowed.", 405);
  }

  const user = await getCurrentUser(request, env);

  if (!user) {
    return errorResponse("Please log in first.", 401);
  }

  const body = await readJSON(request);

  if (!body || typeof body.shiftId !== "string") {
    return errorResponse("Invalid shift request.", 400);
  }

  const shift = SHIFTS.find(item => item.id === body.shiftId);

  if (!shift) {
    return errorResponse("Shift not found.", 404);
  }

  try {
    const response = await shiftCoordinatorRequest(
      env,
      shift.id,
      "/cancel",
      { userId: user.userId }
    );

    const result = await response.json();

    if (!response.ok) {
      return errorResponse(
        result.message || "Unable to cancel this shift.",
        response.status
      );
    }

    return json({
      success: true,
      message: "Your shift has been cancelled."
    });

  } catch (error) {
    console.error("[TUKO CANCEL SHIFT]", error);
    return errorResponse("Unable to cancel this shift.", 502);
  }
}

// --------------------------------------------------
// ADD ATTENDEE
// --------------------------------------------------

async function handleAddAttendee(request, env) {
  if (request.method !== "POST") {
    return errorResponse("Method not allowed.", 405);
  }

  const user = await getCurrentUser(request, env);

  if (!user) {
    return errorResponse("Please log in first.", 401);
  }

  const body = await readJSON(request);
  const shift = SHIFTS.find(item => item.id === body?.shiftId);

  if (!shift) {
    return errorResponse("Shift not found.", 404);
  }

  const username = String(body.username || "").trim();

  if (!username || username.length > 20) {
    return errorResponse("Enter a valid Roblox username.");
  }

  try {
    const state = await getShiftState(env, shift.id);

    if (!state.claim || state.claim.userId !== user.userId) {
      return errorResponse(
        "Only the host can add attendees.",
        403
      );
    }

    const account = await lookupRobloxUsername(username);

    if (!account) {
      return errorResponse("Roblox username not found.", 404);
    }

    const membership = await getUserGroupRoles(account.userId);

    if (!membership.member) {
      return errorResponse(
        "This user is not a member of the Tuko Roblox group.",
        403
      );
    }

    const response = await shiftCoordinatorRequest(
      env,
      shift.id,
      "/attendees/add",
      {
        hostId: user.userId,
        userId: account.userId,
        username: account.username,
        displayName: account.displayName
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return errorResponse(
        result.message || "Unable to add attendee.",
        response.status
      );
    }

    return json({
      success: true,
      message: "Attendee added successfully.",
      state: result.state
    });

  } catch (error) {
    console.error("[TUKO ADD ATTENDEE]", error);
    return errorResponse(
      error.message || "Unable to add attendee.",
      502
    );
  }
}

// --------------------------------------------------
// REMOVE ATTENDEE
// --------------------------------------------------

async function handleRemoveAttendee(request, env) {
  if (request.method !== "POST") {
    return errorResponse("Method not allowed.", 405);
  }

  const user = await getCurrentUser(request, env);

  if (!user) {
    return errorResponse("Please log in first.", 401);
  }

  const body = await readJSON(request);
  const shift = SHIFTS.find(item => item.id === body?.shiftId);

  if (!shift || !body.userId) {
    return errorResponse("Invalid attendee request.");
  }

  try {
    const response = await shiftCoordinatorRequest(
      env,
      shift.id,
      "/attendees/remove",
      {
        hostId: user.userId,
        userId: String(body.userId)
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return errorResponse(
        result.message || "Unable to remove attendee.",
        response.status
      );
    }

    return json({
      success: true,
      message: "Attendee removed.",
      state: result.state
    });

  } catch (error) {
    console.error("[TUKO REMOVE ATTENDEE]", error);
    return errorResponse("Unable to remove attendee.", 502);
  }
}

// --------------------------------------------------
// UPDATE ATTENDANCE
// --------------------------------------------------

async function handleAttendance(request, env) {
  if (request.method !== "POST") {
    return errorResponse("Method not allowed.", 405);
  }

  const user = await getCurrentUser(request, env);

  if (!user) {
    return errorResponse("Please log in first.", 401);
  }

  const body = await readJSON(request);
  const shift = SHIFTS.find(item => item.id === body?.shiftId);

  if (!shift || !body.userId || !body.status) {
    return errorResponse("Invalid attendance request.");
  }

  try {
    const response = await shiftCoordinatorRequest(
      env,
      shift.id,
      "/attendees/attendance",
      {
        hostId: user.userId,
        userId: String(body.userId),
        status: String(body.status)
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return errorResponse(
        result.message || "Unable to update attendance.",
        response.status
      );
    }

    return json({
      success: true,
      message: "Attendance updated.",
      state: result.state
    });

  } catch (error) {
    console.error("[TUKO ATTENDANCE]", error);
    return errorResponse("Unable to update attendance.", 502);
  }
}

// --------------------------------------------------
// PRIVACY POLICY
// --------------------------------------------------

function getPrivacyPolicyHTML() {
  return legalPage(
    "Privacy Policy",
    `
      <h2>1. Introduction</h2>
      <p>This Privacy Policy explains how Tuko Staff Hub collects, uses and protects information when you use our website.</p>

      <h2>2. Information We Collect</h2>
      <p>When you sign in using Roblox, we may receive your Roblox user ID, username, display name and publicly available profile picture.</p>
      <p>We also store information needed to maintain your login session, shift bookings and attendee information.</p>

      <h2>3. Roblox Authentication</h2>
      <p>Tuko Staff Hub uses Roblox OAuth to authenticate your account. We do not ask for or collect your Roblox password.</p>

      <h2>4. Activity Information</h2>
      <p>The website may retrieve playtime information associated with your Roblox account from the Tuko game through Roblox Open Cloud.</p>

      <h2>5. Shift Information</h2>
      <p>When you claim or attend a shift, your Roblox user ID, username and relevant booking or attendance information may be stored. Hosts may add Roblox group members to their shifts.</p>

      <h2>6. How We Use Information</h2>
      <ul>
        <li>To authenticate your Roblox account.</li>
        <li>To display your staff dashboard.</li>
        <li>To display activity and playtime statistics.</li>
        <li>To manage shift bookings and attendance.</li>
        <li>To verify Tuko Roblox group membership.</li>
        <li>To maintain website security and functionality.</li>
      </ul>

      <h2>7. Storage and Security</h2>
      <p>Login sessions and staff information may be stored using Cloudflare services. Reasonable measures are taken to protect stored information.</p>

      <h2>8. Sharing Information</h2>
      <p>Information may be accessible to authorised Tuko management where necessary for staff administration. Shift attendees and hosts are visible to staff using the shift system. We do not sell personal information.</p>

      <h2>9. Third-Party Services</h2>
      <p>This website relies on Roblox and Cloudflare services. Their own privacy policies may also apply.</p>

      <h2>10. Data Retention</h2>
      <p>Session information is automatically set to expire. Other information may be retained for as long as necessary for staff administration and website operation.</p>

      <h2>11. Your Choices</h2>
      <p>You can log out of the website at any time. For questions about information associated with your account, contact Tuko management.</p>

      <h2>12. Changes</h2>
      <p>This policy may be updated when website functionality or information practices change.</p>

      <h2>13. Contact</h2>
      <p>For privacy-related questions, please contact Tuko management through the official Tuko community channels.</p>
    `
  );
}

// --------------------------------------------------
// TERMS OF SERVICE
// --------------------------------------------------

function getTermsHTML() {
  return legalPage(
    "Terms of Service",
    `
      <h2>1. Acceptance</h2>
      <p>By accessing Tuko Staff Hub, you agree to these Terms of Service. If you do not agree, please do not use the website.</p>

      <h2>2. Access and Eligibility</h2>
      <p>You must use a Roblox account to access the website. Signing in confirms your Roblox identity but does not automatically establish that you hold a staff position.</p>

      <h2>3. Account Security</h2>
      <p>You are responsible for keeping access to your Roblox account secure. Do not share your account or attempt to access another person's session.</p>

      <h2>4. Acceptable Use</h2>
      <ul>
        <li>Do not attempt to exploit or disrupt the website.</li>
        <li>Do not attempt to access information belonging to other users without authorisation.</li>
        <li>Do not submit misleading or abusive information.</li>
        <li>Do not interfere with shift bookings or website functionality.</li>
      </ul>

      <h2>5. Staff Responsibilities</h2>
      <p>Staff members are expected to follow Tuko's community rules, staff policies and management instructions.</p>

      <h2>6. Activity Tracking</h2>
      <p>Playtime information may be retrieved from the Tuko Roblox experience and displayed on the dashboard. Displayed information depends on the availability and accuracy of the underlying data.</p>

      <h2>7. Shift Bookings</h2>
      <p>Each shift can be claimed by one host. The host is responsible for managing attendees and recording attendance. Staff members should cancel bookings they can no longer host.</p>

      <h2>8. Availability</h2>
      <p>We do not guarantee that the website will always be available or free from interruptions, errors or maintenance.</p>

      <h2>9. Third-Party Services</h2>
      <p>The website uses services provided by Roblox and Cloudflare. We are not responsible for interruptions or changes to those services.</p>

      <h2>10. Suspension and Access</h2>
      <p>Access may be restricted or withdrawn where necessary to protect the website, its users or the Tuko community.</p>

      <h2>11. Changes to These Terms</h2>
      <p>These terms may be updated when necessary. Continued use of the website after changes are published means you accept the updated terms.</p>

      <h2>12. Contact</h2>
      <p>For questions about these terms, contact Tuko management through the official Tuko community channels.</p>
    `
  );
}

function legalPage(title, content) {
  return `<!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHTML(title)} | Tuko</title>
    ${getStyles()}
  </head>
  <body>
    <main class="legal-wrap">
      <a class="back-link" href="/">Ã¢ÂÂ Back to dashboard</a>
      <div class="legal-card">
        <img class="legal-logo" src="${CONFIG.logo}" alt="Tuko">
        <p class="eyebrow">TUKO STAFF HUB</p>
        <h1>${escapeHTML(title)}</h1>
        <p class="legal-updated">Last updated: 30 December 2026</p>
        ${content}
      </div>
    </main>
  </body>
  </html>`;
}

// --------------------------------------------------
// WEBSITE STYLES
// --------------------------------------------------

function getStyles() {
  return `
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">

  <style>
    :root {
      --pink: ${CONFIG.theme.pink};
      --pink-dark: ${CONFIG.theme.pinkDark};
      --pink-soft: ${CONFIG.theme.pinkSoft};
      --plum: ${CONFIG.theme.plum};
      --muted: ${CONFIG.theme.muted};
      --background: ${CONFIG.theme.background};
      --border: ${CONFIG.theme.border};
      --white: ${CONFIG.theme.white};
      --shadow: 0 8px 30px rgba(180, 91, 145, .08);
    }

    * { box-sizing: border-box; }

    body {
      margin: 0;
      background: var(--background);
      color: var(--plum);
      font-family: 'Nunito', sans-serif;
    }

    a { color: inherit; text-decoration: none; }
    button { font: inherit; cursor: pointer; }

    .topbar {
      min-height: 76px;
      padding: 0 6%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: var(--white);
      border-bottom: 1px solid var(--border);
      gap: 12px;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      font-weight: 900;
      font-size: 20px;
    }

    .brand img {
      width: 42px;
      height: 42px;
      object-fit: contain;
    }

    .profile {
      display: flex;
      align-items: center;
      gap: 11px;
      font-weight: 800;
      font-size: 14px;
    }

    .profile img {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      object-fit: cover;
      background: var(--pink-soft);
    }

    .container {
      max-width: 1120px;
      margin: 0 auto;
      padding: 36px 24px 110px;
    }

    .eyebrow {
      color: var(--pink-dark);
      font-weight: 900;
      letter-spacing: 2px;
      font-size: 11px;
      text-transform: uppercase;
    }

    h1 {
      font-size: clamp(27px, 5vw, 38px);
      line-height: 1.15;
      margin: 7px 0;
      font-weight: 900;
    }

    h2 { font-size: 21px; font-weight: 900; }

    .subtitle {
      color: var(--muted);
      font-size: 14px;
    }

    .welcome {
      background: linear-gradient(120deg, #ffe4f1, #fff7fb);
      border: 1px solid var(--border);
      border-radius: 23px;
      padding: 30px;
      margin-bottom: 25px;
      position: relative;
      overflow: hidden;
    }

    .welcome-flower {
      position: absolute;
      right: 34px;
      top: 50%;
      transform: translateY(-50%);
      width: 116px;
      height: 116px;
      color: rgba(217, 78, 156, .20);
      stroke-width: 1.15;
      pointer-events: none;
      z-index: 0;
    }

    .welcome > :not(.welcome-flower) {
      position: relative;
      z-index: 1;
    }

    .welcome p {
      max-width: 540px;
      color: var(--muted);
      margin-bottom: 0;
      font-size: 14px;
    }

    .login-quote {
      margin-top: 20px;
      padding-top: 15px;
      border-top: 1px solid rgba(217, 78, 156, .18);
      max-width: 560px;
    }

    .login-quote p {
      color: var(--text);
      font-size: 15px;
      font-weight: 700;
      line-height: 1.5;
      margin: 0 0 8px;
    }

    .login-quote .quote-label {
      color: var(--muted);
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 1.2px;
    }

    .grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 17px;
      margin: 22px 0 30px;
    }

    .card {
      background: var(--white);
      border: 1px solid var(--border);
      border-radius: 19px;
      padding: 22px;
      box-shadow: var(--shadow);
      min-width: 0;
    }

    .stat-label {
      color: var(--muted);
      font-size: 13px;
      font-weight: 800;
    }

    .stat-value {
      font-size: 29px;
      font-weight: 900;
      margin-top: 9px;
    }

    .stat-note {
      font-size: 12px;
      color: var(--muted);
      margin-top: 4px;
    }

    .section-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 15px;
      margin: 27px 0 15px;
    }

    .section-heading h2 { margin: 0; }

    .game-card {
      display: flex;
      align-items: center;
      gap: 20px;
    }

    .game-card img {
      width: 92px;
      height: 92px;
      object-fit: cover;
      border-radius: 17px;
    }

    .game-card p {
      color: var(--muted);
      font-size: 13px;
    }

    .primary-button,
    .secondary-button,
    .danger-button {
      border: 0;
      border-radius: 12px;
      padding: 11px 17px;
      font-weight: 900;
      display: inline-block;
      font-size: 13px;
    }

    .primary-button {
      background: var(--pink-dark);
      color: white;
    }

    .primary-button:disabled {
      opacity: .5;
      cursor: not-allowed;
    }

    .secondary-button {
      background: var(--pink-soft);
      color: var(--plum);
    }

    .danger-button {
      background: #ffe6e6;
      color: #a83232;
    }

    .shift-list { display: grid; gap: 13px; }

    
.shift-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  padding: 18px;
  border: 1px solid var(--border);
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 4px 14px rgba(40, 20, 35, 0.045);
  transition: border-color .2s ease, transform .2s ease;
}

.shift-card h3 {
  margin: 0 0 6px;
  font-size: 15px;
  font-weight: 800;
}

.shift-card p {
  margin: 5px 0 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}

.shift-action {
  text-align: right;
  flex-shrink: 0;
}

.shift-action small {
  display: block;
  margin-bottom: 8px;
  color: var(--muted);
  font-size: 11px;
}

.shift-card.unavailable {
  background: #f8f5f7;
  border-color: #e9e0e7;
  box-shadow: none;
  color: #807780;
}

.shift-card.unavailable p,
.shift-card.unavailable small {
  color: #898089;
}

.shift-card.unavailable .primary-button {
  background: #aaa2a9;
  box-shadow: none;
}


    .shift-card.unavailable .primary-button {
      background: #aaa2a9;
    }

    .progress {
      height: 9px;
      border-radius: 20px;
      background: var(--pink-soft);
      overflow: hidden;
      margin-top: 13px;
    }

    .progress-fill {
      height: 100%;
      background: var(--pink-dark);
      border-radius: 20px;
      width: 0%;
    }

    .nav {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      background: rgba(255,255,255,.97);
      border-top: 1px solid var(--border);
      display: flex;
      justify-content: center;
      gap: 8px;
      padding: 9px 10px calc(9px + env(safe-area-inset-bottom));
      z-index: 5;
    }

    .nav button {
      background: transparent;
      border: 0;
      color: var(--muted);
      font-size: 11px;
      font-weight: 900;
      padding: 8px 15px;
      border-radius: 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
      min-width: 65px;
    }

    .nav button svg {
      width: 20px;
      height: 20px;
      stroke-width: 2;
    }

    .nav button.active {
      background: var(--pink-soft);
      color: var(--pink-dark);
    }

    .footer {
      text-align: center;
      padding: 25px;
      color: var(--muted);
      font-size: 12px;
    }

    .footer a { margin: 0 9px; }
    .page-title { margin-bottom: 22px; }

    .empty {
      text-align: center;
      padding: 30px;
      color: var(--muted);
    }

    .requirements-list {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 17px;
    }

    .requirement-card {
      background: var(--white);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 25px;
      box-shadow: var(--shadow);
      min-height: 145px;
    }

    .requirement-card h2 {
      margin: 0 0 12px;
      font-size: 18px;
    }

    .requirement-card p {
      margin: 0;
      color: var(--muted);
      font-size: 14px;
      line-height: 1.7;
      white-space: pre-wrap;
    }

    .rank-tag {
      display: inline-block;
      background: var(--pink-soft);
      color: var(--pink-dark);
      border-radius: 20px;
      padding: 5px 10px;
      font-size: 11px;
      font-weight: 900;
      margin-bottom: 12px;
    }

    .announcement-card {
      background: white;
      border: 1px solid var(--border);
      border-left: 4px solid var(--pink-dark);
      border-radius: 16px;
      padding: 19px;
      margin-bottom: 12px;
      box-shadow: var(--shadow);
    }
.announcement-author {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 13px;
}

.announcement-author img {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
  background: var(--pink-soft);
  border: 2px solid var(--border);
}

.announcement-author-info {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.announcement-author-info strong {
  color: var(--plum);
  font-size: 13px;
  font-weight: 900;
}

.announcement-author-info span {
  color: var(--muted);
  font-size: 11px;
}
    .announcement-card h3 { margin: 0 0 8px; }

    .announcement-card p {
      margin: 0;
      color: var(--muted);
      font-size: 14px;
      line-height: 1.7;
      white-space: pre-wrap;
    }

    .announcement-date {
      font-size: 11px;
      color: var(--muted);
      margin-top: 12px;
    }

    .legal-wrap {
      max-width: 850px;
      margin: 35px auto;
      padding: 0 20px;
    }

    .legal-card {
      background: white;
      padding: 35px;
      border: 1px solid var(--border);
      border-radius: 22px;
      box-shadow: var(--shadow);
    }

    .legal-card h2 {
      margin-top: 27px;
      font-size: 17px;
    }

    .legal-card p,
    .legal-card li {
      color: #86647e;
      font-size: 14px;
      line-height: 1.8;
    }

    .legal-logo {
      width: 55px;
      height: 55px;
      object-fit: contain;
    }

    .legal-updated {
      color: var(--muted);
      font-size: 12px !important;
    }

    .back-link {
      display: inline-block;
      margin-bottom: 17px;
      font-size: 13px;
      font-weight: 900;
      color: var(--pink-dark);
    }

    .login-page {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 20px;
    }

    .login-card {
      max-width: 420px;
      width: 100%;
      text-align: center;
      padding: 38px;
      background: white;
      border: 1px solid var(--border);
      border-radius: 25px;
      box-shadow: var(--shadow);
    }

    .login-card img {
      width: 95px;
      height: 95px;
      object-fit: contain;
    }

    .login-card p {
      color: var(--muted);
      line-height: 1.7;
      font-size: 14px;
    }

    .login-card .primary-button {
      width: 100%;
      margin-top: 18px;
      padding: 14px;
    }

    .detail-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 15px;
      margin-top: 18px;
    }

    .detail-item {
      padding: 14px;
      background: #fff7fb;
      border: 1px solid var(--border);
      border-radius: 13px;
    }

    .detail-item small {
      display: block;
      color: var(--muted);
      font-weight: 800;
      margin-bottom: 5px;
    }

    .detail-item strong { font-size: 14px; }

    .attendee-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      border-bottom: 1px solid var(--border);
      padding: 13px 0;
    }

    .attendee-row:last-child { border-bottom: 0; }

    .attendee-row p {
      margin: 3px 0 0;
      color: var(--muted);
      font-size: 12px;
    }

    .host-tools {
      display: grid;
      gap: 12px;
      margin-top: 15px;
    }

    .host-tools input,
    .host-tools select {
      width: 100%;
      border: 1px solid var(--border);
      border-radius: 11px;
      padding: 12px;
      font: inherit;
      background: #fffafd;
      color: var(--plum);
    }

    .attendance-select {
      width: auto !important;
      max-width: 125px;
      padding: 7px !important;
      font-size: 12px !important;
    }

    /* ADMIN DASHBOARD */

    .admin-layout {
      max-width: 1120px;
      margin: auto;
      padding: 30px 20px 70px;
    }

    .admin-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 15px;
      margin-bottom: 25px;
    }

    .admin-tabs {
      display: flex;
      gap: 9px;
      flex-wrap: wrap;
      margin: 20px 0;
    }

    .admin-tabs button {
      border: 1px solid var(--border);
      background: white;
      color: var(--plum);
      padding: 11px 16px;
      border-radius: 12px;
      font-weight: 900;
    }

    .admin-tabs button.active {
      background: var(--pink-dark);
      color: white;
      border-color: var(--pink-dark);
    }

    .admin-panel { display: none; }
    .admin-panel.active { display: block; }

    .admin-form {
      display: grid;
      gap: 13px;
      max-width: 700px;
    }

    .admin-form label {
      display: block;
      font-size: 13px;
      font-weight: 900;
      margin-bottom: 6px;
    }

    .admin-form input,
    .admin-form textarea,
    .admin-form select {
      width: 100%;
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 13px;
      font: inherit;
      color: var(--plum);
      background: #fffafd;
      outline: none;
    }

    .admin-form textarea {
      min-height: 110px;
      resize: vertical;
    }

    .admin-form input:focus,
    .admin-form textarea:focus,
    .admin-form select:focus {
      border-color: var(--pink-dark);
    }

    .admin-item {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 15px;
      background: white;
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 18px;
      margin-top: 12px;
    }

    .admin-item h3 { margin: 0 0 6px; }

    .admin-item p {
      color: var(--muted);
      font-size: 13px;
      white-space: pre-wrap;
      line-height: 1.6;
    }

    .admin-item-actions {
      display: flex;
      gap: 7px;
      flex-wrap: wrap;
      justify-content: flex-end;
    }

    .admin-item-actions button {
      border: 0;
      border-radius: 9px;
      padding: 8px 11px;
      font-size: 12px;
      font-weight: 900;
    }

    .admin-notice {
      background: #fff0f7;
      border: 1px solid var(--border);
      padding: 14px 17px;
      border-radius: 13px;
      color: var(--plum);
      font-size: 13px;
      line-height: 1.6;
      margin-bottom: 20px;
    }

    .admin-message {
      font-size: 13px;
      font-weight: 900;
      color: var(--pink-dark);
      min-height: 20px;
    }

    @media (max-width: 700px) {
      .grid { grid-template-columns: 1fr; }
      .requirements-list { grid-template-columns: 1fr; }
      .container { padding: 25px 16px 110px; }
      .topbar { padding: 0 17px; min-height: 66px; }
      .welcome { padding: 23px; }
      .welcome-flower {
        right: 12px;
        width: 78px;
        height: 78px;
        opacity: .8;
      }
      .nav { gap: 0; justify-content: space-around; }
      .nav button {
        padding: 8px 4px;
        font-size: 10px;
        min-width: 0;
        flex: 1;
      }
      .shift-card { align-items: flex-start; }
      .shift-action { min-width: 105px; }
      .legal-card { padding: 23px; }
      .game-card { align-items: flex-start; }
      .admin-layout { padding: 22px 15px 50px; }
      .admin-header { align-items: flex-start; flex-direction: column; }
      .admin-item { flex-direction: column; }
      .admin-item-actions { justify-content: flex-start; }
      .detail-grid { grid-template-columns: 1fr; }
      .profile { font-size: 12px; }
    }

.shift-calendar {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.shift-calendar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.shift-calendar-header h3 {
  margin: 0;
  font-size: 16px;
}

.shift-calendar-header button {
  border: 1px solid var(--border);
  background: white;
  color: var(--pink-dark);
  border-radius: 10px;
  width: 36px;
  height: 36px;
  font-size: 22px;
}

.shift-week-days {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 5px;
}

.shift-week-day {
  border: 1px solid var(--border);
  background: white;
  border-radius: 13px;
  padding: 10px 2px;
  text-align: center;
  color: var(--muted);
}

.shift-week-day.active {
  background: var(--pink-dark);
  color: white;
  border-color: var(--pink-dark);
}

.shift-week-day strong,
.shift-week-day span {
  display: block;
}

.shift-week-day span {
  font-size: 11px;
  margin-bottom: 5px;
}

.shift-week-day strong {
  font-size: 14px;
}

.shift-day-heading h3 {
  margin: 0;
  font-size: 18px;
}

  </style>`;
}

// --------------------------------------------------
// LOGIN PAGE
// --------------------------------------------------

function getLoginPage() {
  return `<!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Login | Tuko Staff Hub</title>
    ${getStyles()}
  </head>
  <body>
    <main class="login-page">
      <div class="login-card">
        <img src="${CONFIG.logo}" alt="Tuko">
        <p class="eyebrow">WELCOME TO TUKO</p>
        <h1>Staff Hub</h1>
        <p>Your central hub for Tuko staff resources, activity and shifts.</p>
        <a class="primary-button" href="/login">Continue with Roblox</a>
        <div class="footer">
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
        </div>
      </div>
    </main>
  </body>
  </html>`;
}

// --------------------------------------------------
// ADMIN DASHBOARD
// --------------------------------------------------

function getAdminHTML() {
  return `<!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Tuko Admin Dashboard</title>
    ${getStyles()}
  </head>
  <body>
    <header class="topbar">
      <a class="brand" href="/">
        <img src="${CONFIG.logo}" alt="Tuko">
        <span>Tuko Administration</span>
      </a>
      <a class="secondary-button" href="/">Staff Hub</a>
    </header>

    <main class="admin-layout">
      <div class="admin-header">
        <div>
          <div class="eyebrow">TUKO MANAGEMENT</div>
          <h1>Admin Dashboard</h1>
          <p class="subtitle">Manage staff requirements and announcements.</p>
        </div>
      </div>

      <div class="admin-notice">
        <strong>Access notice:</strong> anyone who knows this URL can currently
        manage the content. Keep the address private.
      </div>

      <div class="admin-tabs">
        <button class="active" onclick="showAdminTab('requirements', this)">
          Requirements
        </button>
        <button onclick="showAdminTab('announcements', this)">
          Announcements
        </button>
      </div>

      <section id="requirements-panel" class="admin-panel active">
        <div class="card">
          <h2 id="requirement-form-title">Create a requirement</h2>
          <p class="subtitle">
            Select one or more Tuko group ranks. All Ranks makes the
            requirement visible to everyone.
          </p>

          <form class="admin-form" id="requirement-form">
            <input type="hidden" id="requirement-id">

            <div>
              <label for="requirement-ranks">Applicable group ranks</label>
              <select id="requirement-ranks" multiple size="7" required>
                <option value="All Ranks">All Ranks</option>
              </select>
              <p class="subtitle">
                On mobile, tap each rank you want to select.
              </p>
            </div>

            <div>
              <label for="requirement-title">Requirement title</label>
              <input id="requirement-title" required maxlength="100"
                placeholder="e.g. Weekly activity">
            </div>

            <div>
              <label for="requirement-description">Description</label>
              <textarea id="requirement-description" required maxlength="2000"
                placeholder="Explain what staff members need to complete..."></textarea>
            </div>

            <div>
              <button class="primary-button" type="submit" id="requirement-submit">
                Save requirement
              </button>
              <button class="secondary-button" type="button"
                onclick="resetRequirementForm()">Clear</button>
            </div>

            <div class="admin-message" id="requirement-message"></div>
          </form>
        </div>

        <div class="section-heading">
          <h2>Current requirements</h2>
        </div>

        <div id="admin-requirements-list">
          <div class="card empty">Loading requirements...</div>
        </div>
      </section>

      <section id="announcements-panel" class="admin-panel">
        <div class="card">
          <h2>Publish an announcement</h2>
          <p class="subtitle">
            Published announcements will appear on the staff hub.
          </p>

          <form class="admin-form" id="announcement-form">
            <div>
              <label for="announcement-title">Announcement title</label>
              <input id="announcement-title" required maxlength="120"
                placeholder="e.g. Important staff update">
            </div>

            <div>
              <label for="announcement-message">Announcement message</label>
              <textarea id="announcement-message" required maxlength="3000"
                placeholder="Write your announcement..."></textarea>
            </div>

            <button class="primary-button" type="submit">
              Publish announcement
            </button>

            <div class="admin-message" id="announcement-message-status"></div>
          </form>
        </div>

        <div class="section-heading">
          <h2>Published announcements</h2>
        </div>

        <div id="admin-announcements-list">
          <div class="card empty">Loading announcements...</div>
        </div>
      </section>
    </main>

    <script>
      let adminData = {
        requirements: [],
        announcements: [],
        roles: []
      };

      async function adminAPI(url, options = {}) {
        const response = await fetch(url, {
          ...options,
          headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
          }
        });

        const result = await response.json();

        if (!response.ok || result.success === false) {
          throw new Error(result.message || "Something went wrong.");
        }

        return result;
      }

      function adminEscape(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;"
        })[char]);
      }

      function showAdminTab(tab, button) {
        document.querySelectorAll(".admin-panel").forEach(panel => {
          panel.classList.remove("active");
        });

        document.querySelectorAll(".admin-tabs button").forEach(item => {
          item.classList.remove("active");
        });

        document.getElementById(tab + "-panel").classList.add("active");
        button.classList.add("active");
      }

      function showAdminMessage(id, message) {
        document.getElementById(id).textContent = message;
      }

      async function loadGroupRoles() {
        const result = await adminAPI("/api/group/roles");
        adminData.roles = result.roles || [];

        const select = document.getElementById("requirement-ranks");

        select.innerHTML =
          '<option value="All Ranks">All Ranks</option>' +
          adminData.roles.map(role =>
            '<option value="' + adminEscape(role.name) + '">' +
            adminEscape(role.name) +
            '</option>'
          ).join("");
      }

      async function loadAdminData() {
        try {
          const result = await adminAPI("/api/admin");

          adminData.requirements = result.requirements || [];
          adminData.announcements = result.announcements || [];

          renderAdminRequirements();
          renderAdminAnnouncements();

        } catch (error) {
          document.getElementById("admin-requirements-list").innerHTML =
            '<div class="card empty">' + adminEscape(error.message) + '</div>';

          document.getElementById("admin-announcements-list").innerHTML =
            '<div class="card empty">' + adminEscape(error.message) + '</div>';
        }
      }

      function renderAdminRequirements() {
        const container = document.getElementById("admin-requirements-list");

        if (!adminData.requirements.length) {
          container.innerHTML =
            '<div class="card empty">No requirements have been created yet.</div>';
          return;
        }

        container.innerHTML = adminData.requirements.map(item => {
          const ranks = Array.isArray(item.ranks)
            ? item.ranks
            : [item.rank || "All Ranks"];

          return '<div class="admin-item">' +
            '<div>' +
            '<span class="rank-tag">' +
            adminEscape(ranks.join(", ")) +
            '</span>' +
            '<h3>' + adminEscape(item.title) + '</h3>' +
            '<p>' + adminEscape(item.description) + '</p>' +
            '</div>' +
            '<div class="admin-item-actions">' +
            '<button class="secondary-button" onclick="editRequirement(\\'' +
            adminEscape(item.id) + '\\')">Edit</button>' +
            '<button class="danger-button" onclick="deleteRequirement(\\'' +
            adminEscape(item.id) + '\\')">Delete</button>' +
            '</div>' +
            '</div>';
        }).join("");
      }

      function renderAdminAnnouncements() {
        const container = document.getElementById("admin-announcements-list");

        if (!adminData.announcements.length) {
          container.innerHTML =
            '<div class="card empty">No announcements have been published yet.</div>';
          return;
        }

        container.innerHTML = adminData.announcements.map(item => {
          const date = item.createdAt
            ? new Date(item.createdAt * 1000).toLocaleString()
            : "Date unavailable";

          return '<div class="admin-item">' +
            '<div>' +
            '<h3>' + adminEscape(item.title) + '</h3>' +
            '<p>' + adminEscape(item.message) + '</p>' +
            '<small class="subtitle">' + adminEscape(date) + '</small>' +
            '</div>' +
            '<div class="admin-item-actions">' +
            '<button class="danger-button" onclick="deleteAnnouncement(\\'' +
            adminEscape(item.id) + '\\')">Delete</button>' +
            '</div>' +
            '</div>';
        }).join("");
      }

      function setSelectedRanks(ranks) {
        const select = document.getElementById("requirement-ranks");

        Array.from(select.options).forEach(option => {
          option.selected = ranks.includes(option.value);
        });
      }

      function getSelectedRanks() {
        return Array.from(
          document.getElementById("requirement-ranks").selectedOptions
        ).map(option => option.value);
      }

      function resetRequirementForm() {
        document.getElementById("requirement-form").reset();
        document.getElementById("requirement-id").value = "";
        setSelectedRanks(["All Ranks"]);

        document.getElementById("requirement-form-title").textContent =
          "Create a requirement";

        document.getElementById("requirement-submit").textContent =
          "Save requirement";

        showAdminMessage("requirement-message", "");
      }

      document.getElementById("requirement-ranks").addEventListener(
        "change",
        event => {
          const select = event.target;
          const allRanks = Array.from(select.options).find(
            option => option.value === "All Ranks"
          );

          if (allRanks && allRanks.selected) {
            Array.from(select.options).forEach(option => {
              if (option.value !== "All Ranks") option.selected = false;
            });
          } else if (allRanks) {
            allRanks.selected = false;
          }
        }
      );

      function editRequirement(id) {
        const item = adminData.requirements.find(
          requirement => requirement.id === id
        );

        if (!item) return;

        document.getElementById("requirement-id").value = item.id;

        setSelectedRanks(
          Array.isArray(item.ranks)
            ? item.ranks
            : [item.rank || "All Ranks"]
        );

        document.getElementById("requirement-title").value = item.title;
        document.getElementById("requirement-description").value =
          item.description;

        document.getElementById("requirement-form-title").textContent =
          "Edit requirement";

        document.getElementById("requirement-submit").textContent =
          "Update requirement";

        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      document.getElementById("requirement-form").addEventListener(
        "submit",
        async event => {
          event.preventDefault();

          const ranks = getSelectedRanks();

          if (!ranks.length) {
            showAdminMessage(
              "requirement-message",
              "Select at least one rank."
            );
            return;
          }

          const id = document.getElementById("requirement-id").value;

          try {
            await adminAPI("/api/admin", {
              method: "POST",
              body: JSON.stringify({
                type: "requirement",
                action: "save",
                id: id || undefined,
                ranks,
                title: document.getElementById("requirement-title").value,
                description:
                  document.getElementById("requirement-description").value
              })
            });

            resetRequirementForm();
            showAdminMessage("requirement-message", "Requirement saved!");
            await loadAdminData();

          } catch (error) {
            showAdminMessage("requirement-message", error.message);
          }
        }
      );

      async function deleteRequirement(id) {
        if (!confirm("Delete this requirement?")) return;

        try {
          await adminAPI("/api/admin", {
            method: "POST",
            body: JSON.stringify({
              type: "requirement",
              action: "delete",
              id
            })
          });

          await loadAdminData();

        } catch (error) {
          alert(error.message);
        }
      }

      document.getElementById("announcement-form").addEventListener(
        "submit",
        async event => {
          event.preventDefault();

          try {
            await adminAPI("/api/admin", {
              method: "POST",
              body: JSON.stringify({
                type: "announcement",
                action: "save",
                title: document.getElementById("announcement-title").value,
                message: document.getElementById("announcement-message").value
              })
            });

            document.getElementById("announcement-form").reset();

            showAdminMessage(
              "announcement-message-status",
              "Announcement published!"
            );

            await loadAdminData();

          } catch (error) {
            showAdminMessage("announcement-message-status", error.message);
          }
        }
      );

      async function deleteAnnouncement(id) {
        if (!confirm("Delete this announcement?")) return;

        try {
          await adminAPI("/api/admin", {
            method: "POST",
            body: JSON.stringify({
              type: "announcement",
              action: "delete",
              id
            })
          });

          await loadAdminData();

        } catch (error) {
          alert(error.message);
        }
      }

      async function initialiseAdmin() {
        try {
          await loadGroupRoles();
          setSelectedRanks(["All Ranks"]);
        } catch (error) {
          showAdminMessage("requirement-message", error.message);
        }

        await loadAdminData();
      }

      initialiseAdmin();
    </script>
  </body>
  </html>`;
}

// --------------------------------------------------
// STAFF DASHBOARD HTML
// --------------------------------------------------

function getDashboardHTML(user, initialShiftId = null) {
  const safeUser = safeScriptJSON(user);
  const safeShiftId = safeScriptJSON(initialShiftId);

  return `<!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Tuko Staff Hub</title>
    ${getStyles()}
    <script src="https://unpkg.com/lucide@latest"></script>
  </head>
  <body>
    <header class="topbar">
      <a class="brand" href="/">
        <img src="${CONFIG.logo}" alt="Tuko">
        <span>Tuko Staff Hub</span>
      </a>

      <div class="profile">
        <span id="profile-name">Staff Member</span>
        <img id="profile-picture" src="${CONFIG.logo}" alt="Profile">
      </div>
    </header>

    <main class="container">
      <section id="home-page">
        <div class="welcome">
          <i class="welcome-flower" data-lucide="flower-2" aria-hidden="true"></i>
          <div class="eyebrow">TUKO STAFF HUB</div>
          <h1>Welcome back, <span id="welcome-name">there</span>!</h1>
          <p>Everything you need for your Tuko staff experience, all in one place.</p>
          <div class="login-quote">
            <p id="login-quote">A little progress each day adds up to big results.</p>
            <span class="quote-label">A LITTLE INSPIRATION FOR TODAY</span>
          </div>
        </div>

        <div class="section-heading"><h2>Announcements</h2></div>
        <div id="staff-announcements">
          <div class="card empty">Loading announcements...</div>
        </div>


        <div class="section-heading"><h2>Our experience</h2></div>

        <div class="card game-card">
          <img src="${CONFIG.logo}" alt="Tuko">
          <div>
            <h3>Tuko Hibachi</h3>
            <p>Visit our Roblox experience and spend some time with the community.</p>
            <a class="primary-button" href="${CONFIG.gameUrl}"
              target="_blank" rel="noopener">Play now</a>
          </div>
        </div>

      </section>

      <section id="activity-page" hidden>
        <div class="page-title">
          <div class="eyebrow">YOUR STATISTICS</div>
          <h1>Activity</h1>
          <p class="subtitle">A look at your recorded Tuko playtime.</p>
        </div>

        <div class="grid">
          <div class="card">
            <div class="stat-label">Weekly playtime</div>
            <div class="stat-value" id="activity-weekly">Loading...</div>
          </div>
          <div class="card">
            <div class="stat-label">Total playtime</div>
            <div class="stat-value" id="activity-total">Loading...</div>
          </div>
          <div class="card">
            <div class="stat-label">Weekly goal</div>
            <div class="stat-value" id="activity-goal">Loading...</div>
          </div>
        </div>

        <div class="card">
          <h2>Weekly progress</h2>
          <div class="progress">
            <div class="progress-fill" id="activity-bar"></div>
          </div>
          <p class="subtitle" id="activity-progress-text">Loading...</p>
        </div>
      </section>

      <section id="shifts-page" hidden>
        <div class="page-title">
  <h1>Sessions</h1>
</div>

        <div class="shift-calendar">
  <div class="shift-calendar-header">
    <button onclick="changeShiftWeek(-1)">â¹</button>
    <h3 id="shift-week-label">This week</h3>
    <button onclick="changeShiftWeek(1)">âº</button>
  </div>

  <div id="shift-week-days" class="shift-week-days"></div>

  <div class="shift-day-heading">
    <h3 id="shift-selected-heading">Today's shifts</h3>
  </div>

  <div id="shift-list" class="shift-list">
    <div class="card empty">Loading shifts...</div>
  </div>
</div>
      </section>

      <section id="shift-details-page" hidden>
        <a href="/shifts" class="back-link">Ã¢ÂÂ Back to shifts</a>

        <div class="page-title">
          <div class="eyebrow">SHIFT INFORMATION</div>
          <h1 id="detail-title">Shift details</h1>
          <p class="subtitle" id="detail-subtitle">Loading shift information...</p>
        </div>

        <div class="card">
          <div class="detail-grid">
            <div class="detail-item">
              <small>Date</small>
              <strong id="detail-date">Loading...</strong>
            </div>
            <div class="detail-item">
              <small>Time</small>
              <strong id="detail-time">Loading...</strong>
            </div>
            <div class="detail-item">
              <small>Duration</small>
              <strong id="detail-duration">Loading...</strong>
            </div>
            <div class="detail-item">
              <small>Location</small>
              <strong id="detail-location">Tuko Hibachi Restaurant</strong>
            </div>
            <div class="detail-item">
              <small>Host</small>
              <strong id="detail-host">Loading...</strong>
            </div>
            <div class="detail-item">
              <small>Booking status</small>
              <strong id="detail-status">Loading...</strong>
            </div>
          </div>

          <div id="detail-actions" style="margin-top:20px"></div>
        </div>

        <div class="section-heading">
          <h2>Attendees</h2>
          <span class="subtitle" id="attendee-count"></span>
        </div>

        <div class="card">
          <div id="attendee-list">
            <div class="empty">Loading attendees...</div>
          </div>
        </div>

        <div class="card" id="host-management" hidden style="margin-top:16px">
          <h2>Host management</h2>
          <p class="subtitle">
            Add a Roblox username. The account must be a member of the Tuko group.
          </p>

          <form class="host-tools" id="add-attendee-form">
            <input
              id="attendee-username"
              maxlength="20"
              placeholder="Enter Roblox username"
              required
            >
            <button class="primary-button" type="submit">Add attendee</button>
            <div class="admin-message" id="attendee-message"></div>
          </form>
        </div>
      </section>

      <section id="requirements-page" hidden>
        <div class="page-title">
          <div class="eyebrow">STAFF INFORMATION</div>
          <h1>Requirements</h1>
          <p class="subtitle">Review the requirements for your Tuko staff rank.</p>
        </div>

        <div id="staff-requirements" class="requirements-list">
          <div class="card empty">Loading requirements...</div>
        </div>
      </section>

      <section id="more-page" hidden>
        <div class="page-title">
          <div class="eyebrow">TUKO STAFF HUB</div>
          <h1>More</h1>
          <p class="subtitle">Your account and website information.</p>
        </div>

        <div class="card">
          <h2>Your Roblox account</h2>
          <p id="account-name" class="subtitle">Loading...</p>
          <p id="account-id" class="subtitle"></p>
          <p id="account-rank" class="subtitle"></p>
          <a class="secondary-button" id="roblox-profile"
            href="#" target="_blank" rel="noopener">View Roblox profile</a>
        </div>

        <div class="card" style="margin-top:15px">
          <h2>Website information</h2>
          <p class="subtitle">Tuko Staff Hub</p>
          <p><a class="back-link" href="/privacy">Privacy Policy</a></p>
          <p><a class="back-link" href="/terms">Terms of Service</a></p>
          <a class="secondary-button" href="/logout">Log out</a>
        </div>
      </section>

      <footer class="footer">
        Tuko Staff Hub<br>
        <a href="/privacy">Privacy Policy</a>
        <a href="/terms">Terms of Service</a>
      </footer>
    </main>

    <nav class="nav">
      <button class="active" data-page="home" onclick="showPage('home')">
        <i data-lucide="house"></i><span>Home</span>
      </button>
      <button data-page="activity" onclick="showPage('activity')">
        <i data-lucide="chart-no-axes-column-increasing"></i><span>Activity</span>
      </button>
      <button data-page="shifts" onclick="showPage('shifts')">
        <i data-lucide="calendar-days"></i><span>Shifts</span>
      </button>
      <button data-page="requirements" onclick="showPage('requirements')">
        <i data-lucide="clipboard-list"></i><span>Requirements</span>
      </button>
      <button data-page="more" onclick="showPage('more')">
        <i data-lucide="menu"></i><span>More</span>
      </button>
    </nav>

    <script>
      const CURRENT_USER = ${safeUser};
      const INITIAL_SHIFT_ID = ${safeShiftId};

      let dashboardData = null;
      let shiftsData = [];
      let currentShift = null;
      let showMyShiftsOnly = false;

      function escapeText(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;"
        })[char]);
      }

      async function api(url, options = {}) {
        const response = await fetch(url, {
          ...options,
          headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
          }
        });

        const result = await response.json();

        if (!response.ok || result.success === false) {
          throw new Error(result.message || "Something went wrong.");
        }

        return result;
      }

      function refreshIcons() {
        if (window.lucide) window.lucide.createIcons();
      }

      function setText(id, value) {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
      }

      function showPage(page) {
        const pages = [
          "home",
          "activity",
          "shifts",
          "shift-details",
          "requirements",
          "more"
        ];

        pages.forEach(name => {
          const element = document.getElementById(name + "-page");
          if (element) element.hidden = name !== page;
        });

        document.querySelectorAll(".nav button").forEach(button => {
          button.classList.toggle(
            "active",
            button.dataset.page === page
          );
        });

        if (page === "shifts") {
          history.pushState({}, "", "/shifts");
          loadShifts();
        }

        if (page === "activity") loadDashboard();
        if (page === "requirements") loadStaffContent();

        refreshIcons();
      }

      async function loadDashboard() {
        try {
          const result = await api("/api/dashboard");
          dashboardData = result;

          const user = result.user;
          const activity = result.activity;
          const username = user.username || "Roblox User";

          setText("profile-name", "@" + username);
          setText("welcome-name", username);
          setText(
            "login-quote",
            user.loginQuote || "A little progress each day adds up to big results."
          );

          setText("weekly-time", activity.weeklyFormatted);
          setText("total-time", activity.totalFormatted);
          setText("goal-progress", activity.progress + "%");

          setText("activity-weekly", activity.weeklyFormatted);
          setText("activity-total", activity.totalFormatted);
          setText("activity-goal", activity.progress + "%");

          setText(
            "activity-progress-text",
            activity.progress + "% of your weekly goal completed."
          );

          const homeGoalBar = document.getElementById("goal-bar");
          if (homeGoalBar) homeGoalBar.style.width = activity.progress + "%";

          document.getElementById("activity-bar").style.width =
            activity.progress + "%";

          if (user.picture) {
            document.getElementById("profile-picture").src = user.picture;
          }

          setText("account-name", "@" + username);
          setText("account-id", "Roblox ID: " + user.userId);

          document.getElementById("roblox-profile").href =
            "https://www.roblox.com/users/" +
            encodeURIComponent(user.userId) +
            "/profile";

          try {
            const content = await api("/api/content");
            setText(
              "account-rank",
              content.group?.member
                ? "Tuko rank: " + content.group.roleName
                : "Tuko group membership: Not verified"
            );
          } catch {
            setText("account-rank", "");
          }

        } catch (error) {
          console.error(error);

          setText("weekly-time", "Unavailable");
          setText("total-time", "Unavailable");
          setText("goal-progress", "--");
          setText("activity-weekly", "Unavailable");
          setText("activity-total", "Unavailable");
          setText("activity-goal", "--");
        }
      }

      async function loadStaffContent() {
        try {
          const result = await api("/api/content");
          const requirements = result.requirements || [];
          const announcements = result.announcements || [];

          const requirementContainer =
            document.getElementById("staff-requirements");

          requirementContainer.innerHTML = requirements.length
            ? requirements.map(item =>
                '<div class="requirement-card">' +
                '<span class="rank-tag">' +
                escapeText(item.rank || "All Ranks") +
                '</span>' +
                '<h2>' + escapeText(item.title) + '</h2>' +
                '<p>' + escapeText(item.description) + '</p>' +
                '</div>'
              ).join("")
            : '<div class="card empty">No requirements have been published for your rank.</div>';

          const announcementContainer =
            document.getElementById("staff-announcements");

          announcementContainer.innerHTML = announcements.length
            ? announcements.map(item => {
                const date = item.createdAt
                  ? new Date(item.createdAt * 1000).toLocaleDateString()
                  : "";

                const author = item.author || {};

const authorName =
  author.displayName || author.username || "Tuko Staff";

const authorUsername = author.username
  ? "@" + author.username
  : "Tuko Management";

const authorPicture = author.picture ||
  (author.userId
    ? "https://www.roblox.com/headshot-thumbnail/image?userId=" +
      encodeURIComponent(author.userId) +
      "&width=150&height=150&format=png"
    : CONFIG.logo);

return '<div class="announcement-card">' +
  '<div class="announcement-author">' +
  '<img src="' + escapeText(authorPicture) +
  '" alt="' + escapeText(authorName) + '">' +
  '<div class="announcement-author-info">' +
  '<strong>' + escapeText(authorName) + '</strong>' +
  '<span>' + escapeText(authorUsername) + '</span>' +
  '</div>' +
  '</div>' +
  '<h3>' + escapeText(item.title) + '</h3>' +
  '<p>' + escapeText(item.message) + '</p>' +
  '<div class="announcement-date">' +
  escapeText(date) +
  '</div>' +
  '</div>';
              }).join("")
            : '<div class="card empty">There are no announcements right now.</div>';

        } catch (error) {
          console.error(error);

          document.getElementById("staff-requirements").innerHTML =
            '<div class="card empty">Unable to load requirements.</div>';

          document.getElementById("staff-announcements").innerHTML =
            '<div class="card empty">Unable to load announcements.</div>';
        }
      }

      function shiftCard(shift) {
        const claimedByMe = shift.claimedByMe;
        const claimedByOther = shift.claimed && !claimedByMe;

        let action = "";

        if (claimedByMe) {
          action =
            '<button class="secondary-button" onclick="openShift(\\'' +
            escapeText(shift.id) +
            '\\')">View shift</button>';
        } else if (claimedByOther) {
          action =
            '<button class="primary-button" disabled>Claimed</button>';
        } else {
          action =
            '<button class="primary-button" onclick="claimShift(\\'' +
            escapeText(shift.id) +
            '\\')">Claim Shift</button>';
        }

        const cardClass = claimedByOther
          ? "card shift-card unavailable"
          : "card shift-card";

        const status = claimedByOther
  ? "Claimed by " + shift.claimantUsername
  : claimedByMe
    ? "You are hosting this shift"
    : "Available to claim";

const formattedDate = shift.date
  ? shift.date.split("-").reverse().join("/")
  : "";

        return '<div class="' + cardClass + '">' +
          '<div>' +
          '<h3>' + escapeText(shift.title) + '</h3>' +
          '<p>' + escapeText(shift.type) + '</p>' +
          '<p>' + escapeText(formattedDate) + ' &middot; ' +
          escapeText(shift.time) + ' &middot; ' +
          escapeText(shift.duration) + '</p>' +
          '<p>' + escapeText(status) + '</p>' +
          '</div>' +
          '<div class="shift-action">' +
          '<small>' + escapeText(shift.location) + '</small>' +
          action +
          '</div>' +
          '</div>';
      }

let selectedShiftDate = new Date();
selectedShiftDate.setHours(0, 0, 0, 0);

function shiftDateObject(value) {
  const parts = String(value).split("-");

  if (parts.length === 3) {
    const year = Number(parts[0]);
    const month = Number(parts[1]) - 1;
    const day = Number(parts[2]);

    const date = new Date(year, month, day);

    if (
      date.getFullYear() === year &&
      date.getMonth() === month &&
      date.getDate() === day
    ) return date;
  }

  const legacy = String(value).split("/");

  if (legacy.length === 3) {
    const day = Number(legacy[0]);
    const month = Number(legacy[1]) - 1;
    const year = 2000 + Number(legacy[2]);

    const date = new Date(year, month, day);

    if (
      date.getDate() === day &&
      date.getMonth() === month &&
      date.getFullYear() === year
    ) return date;
  }

  return null;
}

function sameShiftDay(a, b) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}

function renderShiftCalendar() {
  const daysContainer = document.getElementById("shift-week-days");
  const heading = document.getElementById("shift-selected-heading");
  const weekLabel = document.getElementById("shift-week-label");

  if (!daysContainer || !heading || !weekLabel) return;

  const start = new Date(selectedShiftDate);
  start.setDate(start.getDate() - start.getDay());

  const end = new Date(start);
  end.setDate(end.getDate() + 6);

  weekLabel.textContent =
    start.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) +
    " â " +
    end.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  daysContainer.innerHTML = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(start);
    day.setDate(start.getDate() + i);

    return '<button class="shift-week-day ' +
      (sameShiftDay(day, selectedShiftDate) ? "active" : "") +
      '" onclick="selectShiftDay(' + day.getTime() + ')">' +
      '<span>' + names[i] + '</span>' +
      '<strong>' + day.getDate() + '</strong>' +
      '</button>';
  }).join("");

  heading.textContent =
    sameShiftDay(selectedShiftDate, new Date())
      ? "Today's shifts"
      : selectedShiftDate.toLocaleDateString("en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long"
        });

  const selectedShifts = shiftsData.filter(shift => {
    const date = shiftDateObject(shift.date);
    return date && sameShiftDay(date, selectedShiftDate);
  });

  st").innerHTML =
    selectedShifts.length
      ? selectedShifts.map(shiftCard).join("")
      : '<div class="card empty">No shifts scheduled for this day.</div>';
}

function selectShiftDay(timestamp) {
  selectedShiftDate = new Date(timestamp);
  renderShiftCalendar();
}

function changeShiftWeek(direction) {
  selectedShiftDate.setDate(selectedShiftDate.getDate() + direction * 7);
  renderShiftCalendar();
}

      async function loadShifts() {
        try {
          const result = await api("/api/shifts");
          shiftsData = result.shifts || [];

          const markup = shiftsData.length
            ? shiftsData.map(shiftCard).join("")
            : '<div class="card empty">There are no shifts available.</div>';

          renderShiftCalendar();
          const homeShifts = document.getElementById("home-shifts");

if (homeShifts) {
  homeShifts.innerHTML = markup;
}

        } catch (error) {
          console.error(error);

          document.getElementById("shift-list").innerHTML =
            '<div class="card empty">' +
            escapeText(error.message) +
            '</div>';

          document.getElementById("home-shifts").innerHTML =
            '<div class="card empty">Unable to load shifts.</div>';
        }
      }

      async function claimShift(shiftId) {
        try {
          await api("/api/shifts/claim", {
            method: "POST",
            body: JSON.stringify({ shiftId })
          });

          await loadShifts();
          await openShift(shiftId);

        } catch (error) {
          alert(error.message);
          await loadShifts();
        }
      }

      async function cancelShift(shiftId) {
        if (!confirm("Are you sure you want to cancel this shift?")) {
          return;
        }

        try {
          await api("/api/shifts/cancel", {
            method: "POST",
            body: JSON.stringify({ shiftId })
          });

          alert("Your shift has been cancelled.");
          showPage("shifts");

        } catch (error) {
          alert(error.message);
        }
      }

      async function openShift(shiftId) {
        try {
          const result = await api("/api/shifts");
          shiftsData = result.shifts || [];

          const shift = shiftsData.find(item => item.id === shiftId);

          if (!shift) {
            alert("Shift not found.");
            return;
          }

          currentShift = shift;

          history.pushState({}, "", "/shifts/" + encodeURIComponent(shiftId));

          document.getElementById("home-page").hidden = true;
          document.getElementById("activity-page").hidden = true;
          document.getElementById("shifts-page").hidden = true;
          document.getElementById("requirements-page").hidden = true;
          document.getElementById("more-page").hidden = true;
          document.getElementById("shift-details-page").hidden = false;

          setText("detail-title", shift.title);
          setText("detail-subtitle", shift.type);
          setText("detail-date", shift.date);
          setText("detail-time", shift.time);
          setText("detail-duration", shift.duration);
          setText("detail-location", shift.location);
          setText(
            "detail-host",
            shift.host?.username || "No host"
          );

          setText(
            "detail-status",
            shift.claimedByMe
              ? "You are the host"
              : shift.claimed
                ? "Claimed"
                : "Available"
          );

          const actions = document.getElementById("detail-actions");

          if (shift.claimedByMe) {
            actions.innerHTML =
              '<button class="danger-button" onclick="cancelShift(\\'' +
              escapeText(shift.id) +
              '\\')">Cancel shift</button>';
          } else if (!shift.claimed) {
            actions.innerHTML =
              '<button class="primary-button" onclick="claimShift(\\'' +
              escapeText(shift.id) +
              '\\')">Claim Shift</button>';
          } else {
            actions.innerHTML =
              '<p class="subtitle">This shift is hosted by ' +
              escapeText(shift.claimantUsername) +
              '.</p>';
          }

          renderAttendees(shift);
          refreshIcons();

        } catch (error) {
          alert(error.message);
        }
      }

      function renderAttendees(shift) {
        const attendees = shift.attendees || [];
        const isHost = shift.claimedByMe;

        setText("attendee-count", attendees.length + " attendees");

        const container = document.getElementById("attendee-list");

        let markup = "";

        if (shift.host) {
          markup +=
            '<div class="attendee-row">' +
            '<div><strong>' +
            escapeText(shift.host.username) +
            '</strong><p>Host</p></div>' +
            '<span class="rank-tag">Host</span>' +
            '</div>';
        }

        if (attendees.length) {
          markup += attendees.map(attendee => {
            const controls = isHost
              ? '<div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap">' +
                '<select class="attendance-select" onchange="updateAttendance(\\'' +
                escapeText(shift.id) + '\\',\\'' +
                escapeText(attendee.userId) + '\\',this.value)">' +
                ["Pending", "Attended", "Absent", "Excused"].map(status =>
                  '<option value="' + status + '"' +
                  (attendee.status === status ? " selected" : "") +
                  '>' + status + '</option>'
                ).join("") +
                '</select>' +
                '<button class="danger-button" onclick="removeAttendee(\\'' +
                escapeText(shift.id) + '\\',\\'' +
                escapeText(attendee.userId) +
                '\\')">Remove</button>' +
                '</div>'
              : '<span class="rank-tag">' +
                escapeText(attendee.status || "Pending") +
                '</span>';

            return '<div class="attendee-row">' +
              '<div><strong>' +
              escapeText(attendee.username) +
              '</strong><p>Attendee</p></div>' +
              controls +
              '</div>';
          }).join("");
        } else {
          markup += '<p class="subtitle">No attendees have been added yet.</p>';
        }

        container.innerHTML = markup;

        document.getElementById("host-management").hidden = !isHost;
      }

      document.getElementById("add-attendee-form").addEventListener(
        "submit",
        async event => {
          event.preventDefault();

          if (!currentShift) return;

          const username =
            document.getElementById("attendee-username").value.trim();

          const message = document.getElementById("attendee-message");
          message.textContent = "Checking Roblox account and group membership...";

          try {
            await api("/api/shifts/attendees/add", {
              method: "POST",
              body: JSON.stringify({
                shiftId: currentShift.id,
                username
              })
            });

            document.getElementById("attendee-username").value = "";
            message.textContent = "Attendee added successfully.";

            await openShift(currentShift.id);

          } catch (error) {
            message.textContent = error.message;
          }
        }
      );

      async function removeAttendee(shiftId, userId) {
        if (!confirm("Remove this attendee from the shift?")) return;

        try {
          await api("/api/shifts/attendees/remove", {
            method: "POST",
            body: JSON.stringify({ shiftId, userId })
          });

          await openShift(shiftId);

        } catch (error) {
          alert(error.message);
        }
      }

      async function updateAttendance(shiftId, userId, status) {
        try {
          await api("/api/shifts/attendees/attendance", {
            method: "POST",
            body: JSON.stringify({ shiftId, userId, status })
          });

          await openShift(shiftId);

        } catch (error) {
          alert(error.message);
        }
      }

      async function initialise() {
        refreshIcons();

        await Promise.all([
          loadDashboard(),
          loadShifts(),
          loadStaffContent()
        ]);

        if (INITIAL_SHIFT_ID) {
          await openShift(INITIAL_SHIFT_ID);
        }
      }

      window.addEventListener("popstate", () => {
        const match = location.pathname.match(/^\\/shifts\\/([^/]+)$/);

        if (match) {
          openShift(decodeURIComponent(match[1]));
        } else if (location.pathname === "/shifts") {
          showPage("shifts");
        } else {
          showPage("home");
        }
      });

      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) {
          loadDashboard();
          loadStaffContent();
          loadShifts();
        }
      });

      initialise();
    </script>
  </body>
  </html>`;
}

// --------------------------------------------------
// API ROUTER
// --------------------------------------------------

async function handleAPI(request, env, url) {
  if (request.method === "POST") {
    const origin = request.headers.get("Origin");

    if (!origin || origin !== url.origin) {
      return errorResponse("Invalid request origin.", 403);
    }
  }

  switch (url.pathname) {
    case "/api/dashboard":
      return handleDashboard(request, env);

    case "/api/shifts":
      return handleGetShifts(request, env);

    case "/api/shifts/claim":
      return handleClaimShift(request, env);

    case "/api/shifts/cancel":
      return handleCancelShift(request, env);

    case "/api/shifts/attendees/add":
      return handleAddAttendee(request, env);

    case "/api/shifts/attendees/remove":
      return handleRemoveAttendee(request, env);

    case "/api/shifts/attendees/attendance":
      return handleAttendance(request, env);

    case "/api/content":
      return handlePublicContent(request, env);

    case "/api/admin":
      return handleAdminContent(request, env);

    case "/api/group/roles":
      return handleGroupRoles(request);

    default:
      return errorResponse("API endpoint not found.", 404);
  }
}

// --------------------------------------------------
// MAIN WORKER
// --------------------------------------------------

addEventListener("fetch", event => {
  event.respondWith(handleWorkerRequest(event.request));
});

async function handleWorkerRequest(request) {
  const env = {
    SHIFT_DATA: typeof SHIFT_DATA !== "undefined" ? SHIFT_DATA : null,
    SESSIONS: typeof SESSIONS !== "undefined" ? SESSIONS : null,
    ROBLOX_API_KEY: typeof ROBLOX_API_KEY !== "undefined" ? ROBLOX_API_KEY : "",
    ROBLOX_CLIENT_ID: typeof ROBLOX_CLIENT_ID !== "undefined" ? ROBLOX_CLIENT_ID : "",
    ROBLOX_CLIENT_SECRET: typeof ROBLOX_CLIENT_SECRET !== "undefined" ? ROBLOX_CLIENT_SECRET : "",
    ROBLOX_REDIRECT_URI: typeof ROBLOX_REDIRECT_URI !== "undefined" ? ROBLOX_REDIRECT_URI : ""
  };
    const url = new URL(request.url);

    try {
      if (url.pathname === "/login") {
        return handleLogin(request, env);
      }

      if (url.pathname === "/callback") {
        return handleCallback(request, env);
      }

      if (url.pathname === "/logout") {
        return handleLogout(request, env);
      }

      if (url.pathname === "/privacy") {
        return html(getPrivacyPolicyHTML());
      }

      if (url.pathname === "/terms") {
        return html(getTermsHTML());
      }

      // Hidden admin dashboard.
      // Anyone with the URL can currently access it.
      if (url.pathname === "/admin") {
        return html(getAdminHTML());
      }

      if (url.pathname.startsWith("/api/")) {
        return handleAPI(request, env, url);
      }

      if (url.pathname === "/") {
        const user = await getCurrentUser(request, env);

        if (!user) {
          return html(getLoginPage());
        }

        return html(getDashboardHTML(user));
      }

      const shiftMatch = url.pathname.match(/^\/shifts\/([^/]+)$/);

      if (shiftMatch) {
        const user = await getCurrentUser(request, env);

        if (!user) {
          return Response.redirect(
            new URL("/login", request.url).toString(),
            302
          );
        }

        const shiftId = decodeURIComponent(shiftMatch[1]);

        if (!SHIFTS.some(shift => shift.id === shiftId)) {
          return html(
            "<h1>Shift not found</h1><p>This shift does not exist.</p>",
            404
          );
        }

        return html(getDashboardHTML(user, shiftId));
      }

      if (url.pathname === "/shifts") {
        const user = await getCurrentUser(request, env);

        if (!user) {
          return Response.redirect(
            new URL("/login", request.url).toString(),
            302
          );
        }

        return html(getDashboardHTML(user));
      }

      return html("<h1>404</h1><p>Page not found.</p>", 404);

    } catch (error) {
      console.error("[TUKO WORKER ERROR]", error);

      return html(
        "<h1>Something went wrong</h1>" +
        "<p>Please try again later.</p>",
        500
      );
    }
}
