import {
  buildReleaseManifest,
  isPrerelease,
  parseUrlParams,
  resolveRepoParam,
  resolveVersionParam,
  sendFlashBeacon,
  watchInstallDialog,
} from "./app.js";

export async function runUITests() {
  console.log("Running UI tests...");
  try {
    const button = document.createElement("esp-web-install-button");
    console.assert(button !== null, "Button element should be creatable");

    console.assert(
      isPrerelease("v1.0.0") === false,
      "v1.0.0 is not a prerelease",
    );
    console.assert(
      isPrerelease("v0.1.41") === false,
      "v0.1.41 is not a prerelease",
    );
    console.assert(
      isPrerelease("v1.0.0-rc.1") === true,
      "v1.0.0-rc.1 is a prerelease",
    );
    console.assert(
      isPrerelease("v1.0.0-beta.2") === true,
      "v1.0.0-beta.2 is a prerelease",
    );
    console.assert(
      isPrerelease("v1.0.0-alpha") === true,
      "v1.0.0-alpha is a prerelease",
    );
    console.assert(
      isPrerelease("1.0.0-preview") === true,
      "1.0.0-preview is a prerelease",
    );
    console.assert(
      isPrerelease("") === false,
      "empty string is not a prerelease",
    );
    console.assert(isPrerelease(null) === false, "null is not a prerelease");

    // URL parameter parsing tests
    const parsed = parseUrlParams(
      "?repo=nicholaswilde/cyd-weather-station&device=cyd_28c&version=v0.1.42&prerelease=true&autoload=1&bootloaderAddress=0x0&firmwareAddress=0x10000&partitionsAddress=0x8000",
    );
    console.assert(
      parsed.repo === "nicholaswilde/cyd-weather-station",
      "parseUrlParams extracts repo",
    );
    console.assert(
      parsed.device === "cyd_28c",
      "parseUrlParams extracts device",
    );
    console.assert(
      parsed.version === "v0.1.42",
      "parseUrlParams extracts version",
    );
    console.assert(
      parsed.prerelease === true,
      "parseUrlParams parses prerelease=true",
    );
    console.assert(
      parsed.autoload === true,
      "parseUrlParams parses autoload=1",
    );
    console.assert(
      parsed.bootloaderAddress === "0x0",
      "parseUrlParams extracts bootloaderAddress",
    );
    console.assert(
      parsed.firmwareAddress === "0x10000",
      "parseUrlParams extracts firmwareAddress",
    );
    console.assert(
      parsed.partitionsAddress === "0x8000",
      "parseUrlParams extracts partitionsAddress",
    );

    const emptyParsed = parseUrlParams("");
    console.assert(
      emptyParsed.repo === "" &&
        emptyParsed.prerelease === false &&
        emptyParsed.autoload === false,
      "parseUrlParams defaults cleanly on empty query",
    );

    const repos = [
      "nicholaswilde/cyd-weather-station",
      "nicholaswilde/side-eye",
      "other/side-eye",
    ];
    console.assert(
      resolveRepoParam("nicholaswilde/cyd-weather-station", repos) ===
        "nicholaswilde/cyd-weather-station",
      "resolveRepoParam matches exact repo",
    );
    console.assert(
      resolveRepoParam("cyd-weather-station", repos) ===
        "nicholaswilde/cyd-weather-station",
      "resolveRepoParam matches unique suffix",
    );
    console.assert(
      resolveRepoParam("side-eye", repos) === "",
      "resolveRepoParam rejects ambiguous suffix",
    );
    console.assert(
      resolveRepoParam("unknown/repo", repos) === "",
      "resolveRepoParam returns empty for unknown repo",
    );

    const versions = ["v1.1.0", "v1.0.0"];
    console.assert(
      resolveVersionParam("latest", versions) === "v1.1.0",
      "resolveVersionParam resolves latest",
    );
    console.assert(
      resolveVersionParam("v1.0.0", versions) === "v1.0.0",
      "resolveVersionParam matches exact version",
    );
    console.assert(
      resolveVersionParam("v9.9.9", versions) === "",
      "resolveVersionParam returns empty for missing version",
    );

    // sendFlashBeacon tests
    const beaconCalls = [];
    const ownBeaconDesc = Object.getOwnPropertyDescriptor(
      navigator,
      "sendBeacon",
    );
    try {
      Object.defineProperty(navigator, "sendBeacon", {
        configurable: true,
        writable: true,
        value: (url, data) => {
          beaconCalls.push([url, data]);
          return true;
        },
      });

      console.assert(
        sendFlashBeacon("", "owner/repo", "v1.0.0") === false,
        "sendFlashBeacon returns false on empty url",
      );
      console.assert(
        sendFlashBeacon(
          "https://flash-stats.nicholaswilde.io/event",
          "",
          "v1.0.0",
        ) === false,
        "sendFlashBeacon returns false on empty repo",
      );
      console.assert(
        sendFlashBeacon(
          "https://flash-stats.nicholaswilde.io/event",
          "owner/repo",
          "",
        ) === false,
        "sendFlashBeacon returns false on empty version",
      );
      console.assert(
        beaconCalls.length === 0,
        "sendFlashBeacon should not call navigator.sendBeacon on missing args",
      );

      const sent = sendFlashBeacon(
        "https://flash-stats.nicholaswilde.io/event",
        "nicholaswilde/esp32-web-flasher",
        "v1.4.2",
      );
      console.assert(sent === true, "sendFlashBeacon returns true when sent");
      console.assert(
        beaconCalls.length === 1 &&
          beaconCalls[0][0] === "https://flash-stats.nicholaswilde.io/event" &&
          beaconCalls[0][1] ===
            JSON.stringify({
              repo: "nicholaswilde/esp32-web-flasher",
              version: "v1.4.2",
            }),
        "sendFlashBeacon passes url and JSON payload",
      );

      Object.defineProperty(navigator, "sendBeacon", {
        configurable: true,
        writable: true,
        value: () => {
          throw new Error("boom");
        },
      });
      console.assert(
        sendFlashBeacon(
          "https://flash-stats.nicholaswilde.io/event",
          "owner/repo",
          "v1.0.0",
        ) === false,
        "sendFlashBeacon catches errors and returns false",
      );
    } finally {
      if (ownBeaconDesc) {
        Object.defineProperty(navigator, "sendBeacon", ownBeaconDesc);
      } else {
        delete navigator.sendBeacon;
      }
    }

    // watchInstallDialog tests
    const fakeDialog = document.createElement("div");
    const shadow = fakeDialog.attachShadow({ mode: "open" });
    let completeCount = 0;
    const cleanupDialog = watchInstallDialog(fakeDialog, () => {
      completeCount += 1;
    });

    const msgEl = document.createElement("ewt-page-message");
    msgEl.setAttribute("label", "Installing");
    shadow.appendChild(msgEl);
    await Promise.resolve();
    console.assert(
      completeCount === 0,
      "watchInstallDialog ignores non-complete labels",
    );

    msgEl.setAttribute("label", "Installation complete!");
    await Promise.resolve();
    console.assert(
      completeCount === 1,
      "watchInstallDialog triggers once on Installation complete!",
    );

    const dupMsg = document.createElement("ewt-page-message");
    dupMsg.setAttribute("label", "Installation complete!");
    shadow.appendChild(dupMsg);
    await Promise.resolve();
    console.assert(
      completeCount === 1,
      "watchInstallDialog does not duplicate callback for same install",
    );

    fakeDialog.dispatchEvent(new CustomEvent("closed"));
    cleanupDialog();

    // buildReleaseManifest tests
    const defaultCfg = {
      githubRepos: {
        "nicholaswilde/side-eye": { addresses: null },
      },
      defaultAddresses: {
        bootloader: "0x1000",
        partitions: "0x8000",
        app: "0x10000",
      },
    };
    const defaultManifest = buildReleaseManifest(
      "nicholaswilde/side-eye",
      "v0.2.5",
      "https://example.com/fw",
      defaultCfg,
    );
    console.assert(
      defaultManifest.builds[0].chipFamily === "ESP32",
      "buildReleaseManifest defaults chipFamily to ESP32",
    );
    console.assert(
      defaultManifest.builds[0].parts[0].offset === 0x1000 &&
        defaultManifest.builds[0].parts[1].offset === 0x8000 &&
        defaultManifest.builds[0].parts[2].offset === 0x10000,
      "buildReleaseManifest uses defaultAddresses when repo addresses is null",
    );

    const s3Cfg = {
      githubRepos: {
        "nicholaswilde/cpa-remote": {
          chipFamily: "ESP32-S3",
          addresses: {
            bootloader: "0x0",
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
    };
    const s3Manifest = buildReleaseManifest(
      "nicholaswilde/cpa-remote",
      "v0.1.0",
      "https://example.com/fw",
      s3Cfg,
    );
    console.assert(
      s3Manifest.builds[0].chipFamily === "ESP32-S3",
      "buildReleaseManifest uses repo chipFamily ESP32-S3",
    );
    console.assert(
      s3Manifest.builds[0].parts[0].path ===
        "https://example.com/fw/bootloader.bin" &&
        s3Manifest.builds[0].parts[0].offset === 0 &&
        s3Manifest.builds[0].parts[1].offset === 0x8000 &&
        s3Manifest.builds[0].parts[2].offset === 0x10000,
      "buildReleaseManifest uses 0x0 bootloader offset for ESP32-S3",
    );

    const partialCfg = {
      githubRepos: {
        "nicholaswilde/partial": {
          addresses: {
            bootloader: "0x0",
          },
        },
      },
      defaultAddresses: {
        bootloader: "0x1000",
        partitions: "0x8000",
        app: "0x10000",
      },
    };
    const partialManifest = buildReleaseManifest(
      "nicholaswilde/partial",
      "v1.0.0",
      "https://example.com/fw",
      partialCfg,
    );
    console.assert(
      partialManifest.builds[0].parts[0].offset === 0 &&
        partialManifest.builds[0].parts[1].offset === 0x8000 &&
        partialManifest.builds[0].parts[2].offset === 0x10000,
      "buildReleaseManifest merges partial repo addresses with defaultAddresses",
    );

    console.log("✅ UI tests passed!");
  } catch (e) {
    console.error("❌ UI tests failed:", e);
  }
}
