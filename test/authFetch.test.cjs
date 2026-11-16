/* eslint-disable @typescript-eslint/no-require-imports */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const typescript = require("typescript");

const authFetchPath = path.resolve(
  __dirname,
  "../src/features/admin/api/authFetch.js"
);
const donationApiPath = path.resolve(
  __dirname,
  "../src/features/donations/api/donation.api.ts"
);
const adminApiPath = path.resolve(
  __dirname,
  "../src/features/admin/api/admin.api.ts"
);

function loadTypeScriptModule(targetPath) {
  delete require.cache[authFetchPath];
  const previousExtensionHandler = require.extensions[".ts"];

  require.extensions[".ts"] = (module, filename) => {
    const source = fs.readFileSync(filename, "utf8");
    const compiled = typescript.transpileModule(source, {
      compilerOptions: {
        module: typescript.ModuleKind.CommonJS,
        target: typescript.ScriptTarget.ES2020,
      },
    });
    module._compile(compiled.outputText, filename);
  };

  try {
    return require(targetPath);
  } finally {
    if (previousExtensionHandler) {
      require.extensions[".ts"] = previousExtensionHandler;
    } else {
      delete require.extensions[".ts"];
    }
    delete require.cache[targetPath];
    delete require.cache[authFetchPath];
  }
}

test("platform settings PUT sends admin credentials and preserves its request contract", async () => {
  const previousBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  const originalFetch = global.fetch;
  process.env.NEXT_PUBLIC_API_BASE_URL = "https://api.example.test";
  let recordedRequest;

  global.fetch = async (input, init) => {
    recordedRequest = { input, init };
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  try {
    const { updatePlatformSettings } = loadTypeScriptModule(donationApiPath);
    const payload = {
      defaultTipPercent: 10,
      tipOptions: [10, 15, 20],
      isTipEnabled: true,
    };

    const result = await updatePlatformSettings(payload);

    assert.deepEqual(result, { success: true });
    assert.equal(recordedRequest.input, "https://api.example.test/api/platform-settings");
    assert.equal(recordedRequest.init.method, "PUT");
    assert.equal(recordedRequest.init.credentials, "include");
    assert.equal(
      recordedRequest.init.headers["Content-Type"],
      "application/json"
    );
    assert.equal(recordedRequest.init.body, JSON.stringify(payload));
  } finally {
    global.fetch = originalFetch;
    if (previousBaseUrl === undefined) {
      delete process.env.NEXT_PUBLIC_API_BASE_URL;
    } else {
      process.env.NEXT_PUBLIC_API_BASE_URL = previousBaseUrl;
    }
    delete require.cache[authFetchPath];
  }
});

test("platform settings retries once after an admin session refresh", async () => {
  const previousBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  const originalFetch = global.fetch;
  process.env.NEXT_PUBLIC_API_BASE_URL = "https://api.example.test";
  const requests = [];

  global.fetch = async (input, init) => {
    requests.push({ input, init });
    if (requests.length === 1) {
      return new Response("", { status: 401 });
    }
    if (String(input).endsWith("/api/auth/admin-refresh")) {
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }
    return new Response(JSON.stringify({ success: true }), { status: 200 });
  };

  try {
    const { updatePlatformSettings } = loadTypeScriptModule(donationApiPath);
    const result = await updatePlatformSettings({ defaultTipPercent: 12 });

    assert.equal(result.success, true);
    assert.equal(requests.length, 3);
    assert.equal(requests[0].init.credentials, "include");
    assert.equal(requests[1].init.credentials, "include");
    assert.equal(requests[2].init.credentials, "include");
    assert.equal(
      requests[1].input,
      "https://api.example.test/api/auth/admin-refresh"
    );
    assert.equal(requests[2].input, requests[0].input);
  } finally {
    global.fetch = originalFetch;
    if (previousBaseUrl === undefined) {
      delete process.env.NEXT_PUBLIC_API_BASE_URL;
    } else {
      process.env.NEXT_PUBLIC_API_BASE_URL = previousBaseUrl;
    }
    delete require.cache[authFetchPath];
  }
});

test("admin logout posts to the cookie-scoped endpoint with session credentials", async () => {
  const previousBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  const originalFetch = global.fetch;
  process.env.NEXT_PUBLIC_API_BASE_URL = "https://api.example.test";
  let recordedRequest;

  global.fetch = async (input, init) => {
    recordedRequest = { input, init };
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  try {
    const { adminLogout } = loadTypeScriptModule(adminApiPath);
    const result = await adminLogout();

    assert.deepEqual(result, { success: true });
    assert.equal(
      recordedRequest.input,
      "https://api.example.test/api/auth/admin-refresh/logout"
    );
    assert.equal(recordedRequest.init.method, "POST");
    assert.equal(recordedRequest.init.credentials, "include");
  } finally {
    global.fetch = originalFetch;
    if (previousBaseUrl === undefined) {
      delete process.env.NEXT_PUBLIC_API_BASE_URL;
    } else {
      process.env.NEXT_PUBLIC_API_BASE_URL = previousBaseUrl;
    }
    delete require.cache[authFetchPath];
  }
});

test("failed admin refresh clears persisted admin state and redirects from admin routes", async () => {
  const previousBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  const originalFetch = global.fetch;
  const originalWindow = global.window;
  process.env.NEXT_PUBLIC_API_BASE_URL = "https://api.example.test";
  const removedItems = [];
  const redirects = [];

  global.window = {
    localStorage: {
      removeItem(key) {
        removedItems.push(key);
      },
    },
    location: {
      pathname: "/admin/platform-setting",
      replace(pathname) {
        redirects.push(pathname);
      },
    },
  };
  global.fetch = async () => new Response("", { status: 401 });

  try {
    delete require.cache[authFetchPath];
    const { authFetch } = require(authFetchPath);
    const response = await authFetch(
      "https://api.example.test/api/platform-settings",
      { method: "PUT" }
    );

    assert.equal(response.status, 401);
    assert.deepEqual(removedItems, ["admin-auth-storage"]);
    assert.deepEqual(redirects, ["/admin/login"]);
  } finally {
    global.fetch = originalFetch;
    if (originalWindow === undefined) {
      delete global.window;
    } else {
      global.window = originalWindow;
    }
    if (previousBaseUrl === undefined) {
      delete process.env.NEXT_PUBLIC_API_BASE_URL;
    } else {
      process.env.NEXT_PUBLIC_API_BASE_URL = previousBaseUrl;
    }
    delete require.cache[authFetchPath];
  }
});

test("admin refresh network errors are surfaced without treating the session as expired", async () => {
  const previousBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  const originalFetch = global.fetch;
  const originalWindow = global.window;
  process.env.NEXT_PUBLIC_API_BASE_URL = "https://api.example.test";
  const removedItems = [];

  global.window = {
    localStorage: {
      removeItem(key) {
        removedItems.push(key);
      },
    },
    location: {
      pathname: "/admin/platform-setting",
      replace() {},
    },
  };
  global.fetch = async (input) => {
    if (String(input).endsWith("/api/auth/admin-refresh")) {
      throw new Error("refresh network unavailable");
    }
    return new Response("", { status: 401 });
  };

  try {
    delete require.cache[authFetchPath];
    const { authFetch } = require(authFetchPath);
    await assert.rejects(
      authFetch("https://api.example.test/api/platform-settings", {
        method: "PUT",
      }),
      /refresh network unavailable/
    );
    assert.deepEqual(removedItems, []);
  } finally {
    global.fetch = originalFetch;
    if (originalWindow === undefined) {
      delete global.window;
    } else {
      global.window = originalWindow;
    }
    if (previousBaseUrl === undefined) {
      delete process.env.NEXT_PUBLIC_API_BASE_URL;
    } else {
      process.env.NEXT_PUBLIC_API_BASE_URL = previousBaseUrl;
    }
    delete require.cache[authFetchPath];
  }
});
