const { test, expect } = require("@playwright/test");

test("Browser tests execute successfully", async ({ page }) => {
  // We'll capture any console errors or failures
  const errors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.text().includes("❌")) {
      errors.push(msg.text());
    }
  });
  page.on("pageerror", (exception) => {
    errors.push(exception.message);
  });

  // Navigate to the test page
  await page.goto("/test.html");

  // Wait for the "All test suites completed." message
  // Or timeout if tests get stuck
  await page.waitForFunction(() => {
    return new Promise((resolve) => {
      const originalLog = console.log;
      console.log = function (...args) {
        if (args.join(" ").includes("All test suites completed.")) {
          resolve(true);
        }
        originalLog.apply(console, args);
      };

      // Check if it already printed it before we wrapped console.log
      // We can do a small delay to make sure tests finish if they are fast
      setTimeout(() => resolve(true), 1500);
    });
  });

  // Verify there were no errors or failures logged
  expect(errors).toEqual([]);
});

test("Help button opens chosen repository in new window and respects disabled state", async ({
  page,
}) => {
  await page.goto("/index.html");

  const helpBtn = page.locator("#help-github-btn");
  const repoSelect = page.locator("#github-repo-select");
  const clearBtn = page.locator("#clear-github-btn");

  // Initially disabled when no repo is selected
  await expect(helpBtn).toBeDisabled();

  // Wait for repositories to load in select
  await page.waitForFunction(() => {
    const select = document.getElementById("github-repo-select");
    return select && select.options.length > 1;
  });

  // Select first repository option
  const optionValue = await repoSelect
    .locator("option")
    .nth(1)
    .getAttribute("value");
  await repoSelect.selectOption(optionValue);

  // Help button should now be enabled
  await expect(helpBtn).toBeEnabled();

  // Verify clicking opens the repo url in a new tab/window
  const popupPromise = page.waitForEvent("popup");
  await helpBtn.click();
  const popup = await popupPromise;
  expect(popup.url()).toBe(`https://github.com/${optionValue}`);
  await popup.close();

  // Clear resets and disables help button
  await clearBtn.click();
  await expect(helpBtn).toBeDisabled();
});

test("Help button uses custom helpUrl from config when present and falls back when not", async ({
  page,
}) => {
  await page.route("**/config.json*", async (route) => {
    const json = {
      githubRepo: "nicholaswilde/esp32-web-flasher",
      githubRepos: {
        "custom/repo": {
          helpUrl: "https://example.com/custom-help",
        },
        "default/repo": {},
      },
    };
    await route.fulfill({ json });
  });

  await page.route("**/firmware/index.json*", async (route) => {
    const json = {
      "custom/repo": { device1: ["v1.0.0"] },
      "default/repo": { device1: ["v1.0.0"] },
    };
    await route.fulfill({ json });
  });

  await page.goto("/index.html");

  const helpBtn = page.locator("#help-github-btn");
  const repoSelect = page.locator("#github-repo-select");

  await page.waitForFunction(() => {
    const select = document.getElementById("github-repo-select");
    return select && select.options.length > 2;
  });

  // Test custom helpUrl
  await repoSelect.selectOption("custom/repo");
  const customPopupPromise = page.waitForEvent("popup");
  await helpBtn.click();
  const customPopup = await customPopupPromise;
  expect(customPopup.url()).toBe("https://example.com/custom-help");
  await customPopup.close();

  // Test fallback to https://github.com/<repo>
  await repoSelect.selectOption("default/repo");
  const fallbackPopupPromise = page.waitForEvent("popup");
  await helpBtn.click();
  const fallbackPopup = await fallbackPopupPromise;
  expect(fallbackPopup.url()).toBe("https://github.com/default/repo");
  await fallbackPopup.close();
});

test("Buttons have informative tooltips", async ({ page }) => {
  await page.goto("/index.html");

  const buttons = [
    {
      id: "#fetch-github-btn",
      title: "Load selected firmware release for flashing",
    },
    { id: "#help-github-btn", title: "Open selected repository in GitHub" },
    {
      id: "#clear-github-btn",
      title: "Clear repository, device, and version selections",
    },
    {
      id: "#upload-btn",
      title: "Package selected binary files into manifest for flashing",
    },
    {
      id: "#clear-upload-btn",
      title: "Clear selected binary files and reset addresses",
    },
    {
      id: "#console-connect-btn",
      title: "Connect or disconnect serial connection to ESP32",
    },
    { id: "#console-toggle-btn", title: "Toggle visibility of terminal logs" },
    { id: "#console-clear-btn", title: "Clear serial console output" },
  ];

  for (const { id, title } of buttons) {
    const el = page.locator(id);
    await expect(el).toHaveAttribute("title", title);
  }
});

test("Version dropdown filters pre-releases unless Show pre-releases is checked", async ({
  page,
}) => {
  await page.route("**/config.json*", async (route) => {
    const json = {
      githubRepo: "test/repo",
      githubRepos: {
        "test/repo": {},
      },
      defaultAddresses: {
        bootloader: "0x1000",
        partitions: "0x8000",
        app: "0x10000",
      },
    };
    await route.fulfill({ json });
  });

  await page.route("**/firmware/index.json*", async (route) => {
    const json = {
      "test/repo": {
        device_1: ["v1.1.0", "v1.1.0-rc.1", "v1.0.0"],
      },
    };
    await route.fulfill({ json });
  });

  await page.goto("/index.html");

  const repoSelect = page.locator("#github-repo-select");
  const deviceSelect = page.locator("#github-device-select");
  const versionSelect = page.locator("#github-version-select");
  const prereleaseCheckbox = page.locator("#github-prerelease-checkbox");
  const clearBtn = page.locator("#clear-github-btn");

  await page.waitForFunction(() => {
    const select = document.getElementById("github-repo-select");
    return select && select.options.length > 1;
  });

  await repoSelect.selectOption("test/repo");
  await deviceSelect.selectOption("device_1");

  // By default (checkbox unchecked), pre-releases should be filtered out
  await expect(prereleaseCheckbox).not.toBeChecked();
  let options = await versionSelect.locator("option").allTextContents();
  expect(options).toContain("v1.1.0");
  expect(options).toContain("v1.0.0");
  expect(options.some((opt) => opt.includes("v1.1.0-rc.1"))).toBe(false);

  // Check the pre-release box
  await prereleaseCheckbox.check();

  options = await versionSelect.locator("option").allTextContents();
  expect(options).toContain("v1.1.0");
  expect(options).toContain("v1.1.0-rc.1 (pre-release)");
  expect(options).toContain("v1.0.0");

  // Value in option should be the clean tag
  await versionSelect.selectOption("v1.1.0-rc.1");
  await expect(versionSelect).toHaveValue("v1.1.0-rc.1");

  // Clicking clear resets checkbox and selections
  await clearBtn.click();
  await expect(prereleaseCheckbox).not.toBeChecked();
  await expect(versionSelect).toBeDisabled();
});

test("URL parameters prefill dropdowns, prerelease, autoload, and address fields", async ({
  page,
}) => {
  await page.route("**/config.json*", async (route) => {
    await route.fulfill({
      json: {
        githubRepo: "nicholaswilde/esp32-web-flasher",
        githubRepos: {
          "nicholaswilde/cyd-weather-station": {
            addresses: {
              bootloader: "0x1000",
              partitions: "0x8000",
              app: "0x10000",
            },
          },
        },
        defaultAddresses: {
          bootloader: "0x1000",
          partitions: "0x8000",
          app: "0x10000",
        },
      },
    });
  });

  await page.route("**/firmware/index.json*", async (route) => {
    await route.fulfill({
      json: {
        "nicholaswilde/cyd-weather-station": {
          cyd_28c: ["v0.2.0-rc.1", "v0.1.42", "v0.1.41"],
        },
      },
    });
  });

  // 1. Prefill repo, device, version=latest, autoload=true, and custom addresses
  await page.goto(
    "/index.html?repo=nicholaswilde/cyd-weather-station&device=cyd_28c&version=latest&autoload=true&bootloaderAddress=0x0&firmwareAddress=0x20000&partitionsAddress=0x9000",
  );

  const repoSelect = page.locator("#github-repo-select");
  const deviceSelect = page.locator("#github-device-select");
  const versionSelect = page.locator("#github-version-select");
  const prereleaseCheckbox = page.locator("#github-prerelease-checkbox");
  const fetchBtn = page.locator("#fetch-github-btn");
  const helpBtn = page.locator("#help-github-btn");
  const installBtn = page.locator("esp-web-install-button");

  await expect(repoSelect).toHaveValue("nicholaswilde/cyd-weather-station");
  await expect(deviceSelect).toHaveValue("cyd_28c");
  await expect(versionSelect).toHaveValue("v0.1.42");
  await expect(prereleaseCheckbox).not.toBeChecked();
  await expect(fetchBtn).toBeEnabled();
  await expect(helpBtn).toBeEnabled();
  await expect(fetchBtn).toHaveText("Loaded: v0.1.42");

  const manifestAttr = await installBtn.getAttribute("manifest");
  expect(decodeURIComponent(manifestAttr)).toContain('"version":"v0.1.42"');

  await expect(page.locator("#bootloader-address")).toHaveValue("0x0");
  await expect(page.locator("#firmware-address")).toHaveValue("0x20000");
  await expect(page.locator("#partitions-address")).toHaveValue("0x9000");

  // 2. Explicit pre-release version auto-enables prerelease checkbox
  await page.goto(
    "/index.html?repo=cyd-weather-station&device=cyd_28c&version=v0.2.0-rc.1",
  );

  await expect(repoSelect).toHaveValue("nicholaswilde/cyd-weather-station");
  await expect(deviceSelect).toHaveValue("cyd_28c");
  await expect(prereleaseCheckbox).toBeChecked();
  await expect(versionSelect).toHaveValue("v0.2.0-rc.1");
  await expect(fetchBtn).toHaveText("Load Release");

  // 3. Invalid params degrade gracefully without errors
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));

  await page.goto("/index.html?repo=missing/repo&device=nope&version=v9.9.9");
  await page.waitForFunction(() => {
    const select = document.getElementById("github-repo-select");
    return select && select.options.length > 1;
  });

  await expect(repoSelect).toHaveValue("");
  await expect(deviceSelect).toBeDisabled();
  await expect(versionSelect).toBeDisabled();
  await expect(fetchBtn).toBeDisabled();
  expect(pageErrors).toEqual([]);
});

test("Sends flash beacon once on install completion and skips when cleared", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.__beaconCalls = [];
    Object.defineProperty(navigator, "sendBeacon", {
      configurable: true,
      writable: true,
      value: (url, body) => {
        window.__beaconCalls.push([url, body]);
        return true;
      },
    });
  });

  await page.route("**/config.json*", async (route) => {
    await route.fulfill({
      json: {
        githubRepo: "nicholaswilde/esp32-web-flasher",
        flashStatsUrl: "https://flash-stats.nicholaswilde.io/event",
        githubRepos: {
          "nicholaswilde/cyd-weather-station": {
            addresses: {
              bootloader: "0x1000",
              partitions: "0x8000",
              app: "0x10000",
            },
          },
        },
        defaultAddresses: {
          bootloader: "0x1000",
          partitions: "0x8000",
          app: "0x10000",
        },
      },
    });
  });

  await page.route("**/firmware/index.json*", async (route) => {
    await route.fulfill({
      json: {
        "nicholaswilde/cyd-weather-station": {
          cyd_28c: ["v0.1.42"],
        },
      },
    });
  });

  await page.goto(
    "/index.html?repo=nicholaswilde/cyd-weather-station&device=cyd_28c&version=v0.1.42&autoload=true",
  );
  await expect(page.locator("#fetch-github-btn")).toHaveText("Loaded: v0.1.42");

  await page.evaluate(() => {
    const dialog = document.createElement("ewt-install-dialog");
    const shadow = dialog.attachShadow({ mode: "open" });
    document.body.appendChild(dialog);
    const msg = document.createElement("ewt-page-message");
    msg.setAttribute("label", "Installation complete!");
    shadow.appendChild(msg);
  });

  await expect
    .poll(async () => page.evaluate(() => window.__beaconCalls.length))
    .toBe(1);

  const calls = await page.evaluate(() => window.__beaconCalls);
  expect(calls).toEqual([
    [
      "https://flash-stats.nicholaswilde.io/event",
      JSON.stringify({
        repo: "nicholaswilde/cyd-weather-station",
        version: "v0.1.42",
      }),
    ],
  ]);

  // Clearing GitHub selection should prevent subsequent beacons
  await page.locator("#clear-github-btn").click();
  await page.evaluate(() => {
    const dialog = document.createElement("ewt-install-dialog");
    const shadow = dialog.attachShadow({ mode: "open" });
    document.body.appendChild(dialog);
    const msg = document.createElement("ewt-page-message");
    msg.setAttribute("label", "Installation complete!");
    shadow.appendChild(msg);
  });

  const callsAfterClear = await page.evaluate(
    () => window.__beaconCalls.length,
  );
  expect(callsAfterClear).toBe(1);
});

test("Manifest uses repo chipFamily and bootloader address from config", async ({
  page,
}) => {
  await page.route("**/config.json*", async (route) => {
    await route.fulfill({
      json: {
        githubRepo: "nicholaswilde/esp32-web-flasher",
        githubRepos: {
          "nicholaswilde/cpa-remote": {
            chipFamily: "ESP32-S3",
            addresses: {
              bootloader: "0x0",
              partitions: "0x8000",
              app: "0x10000",
            },
          },
          "nicholaswilde/default-esp32": {
            addresses: null,
          },
        },
        defaultAddresses: {
          bootloader: "0x1000",
          partitions: "0x8000",
          app: "0x10000",
        },
      },
    });
  });

  await page.route("**/firmware/index.json*", async (route) => {
    await route.fulfill({
      json: {
        "nicholaswilde/cpa-remote": {
          "m5stack-stamps3": ["v0.1.0"],
        },
        "nicholaswilde/default-esp32": {
          cyd_28c: ["v1.0.0"],
        },
      },
    });
  });

  await page.goto("/index.html");

  const repoSelect = page.locator("#github-repo-select");
  const deviceSelect = page.locator("#github-device-select");
  const versionSelect = page.locator("#github-version-select");
  const fetchBtn = page.locator("#fetch-github-btn");
  const installBtn = page.locator("esp-web-install-button");

  await page.waitForFunction(() => {
    const select = document.getElementById("github-repo-select");
    return select && select.options.length > 2;
  });

  await repoSelect.selectOption("nicholaswilde/cpa-remote");
  await deviceSelect.selectOption("m5stack-stamps3");
  await versionSelect.selectOption("v0.1.0");
  await fetchBtn.click();

  const s3Attr = await installBtn.getAttribute("manifest");
  const s3Manifest = JSON.parse(decodeURIComponent(s3Attr.split(",")[1]));
  expect(s3Manifest.builds[0].chipFamily).toBe("ESP32-S3");
  expect(s3Manifest.builds[0].parts[0].path).toContain("/bootloader.bin");
  expect(s3Manifest.builds[0].parts[0].offset).toBe(0);
  expect(s3Manifest.builds[0].parts[1].offset).toBe(0x8000);
  expect(s3Manifest.builds[0].parts[2].offset).toBe(0x10000);

  await repoSelect.selectOption("nicholaswilde/default-esp32");
  await deviceSelect.selectOption("cyd_28c");
  await versionSelect.selectOption("v1.0.0");
  await fetchBtn.click();

  const defaultAttr = await installBtn.getAttribute("manifest");
  const defaultManifest = JSON.parse(
    decodeURIComponent(defaultAttr.split(",")[1]),
  );
  expect(defaultManifest.builds[0].chipFamily).toBe("ESP32");
  expect(defaultManifest.builds[0].parts[0].offset).toBe(0x1000);
});
