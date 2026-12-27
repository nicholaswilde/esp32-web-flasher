import { fetchReleaseManifest, applyManifestToButton } from "./github.js";

export async function runGitHubTests() {
  console.log("Running GitHub tests...");

  const originalFetch = window.fetch;

  window.fetch = async (url) => {
    if (url.includes("config.json")) {
      return {
        ok: true,
        json: async () => ({
          githubRepo: "test/repo",
          defaultAddresses: {
            bootloader: "0x1000",
            partitions: "0x8000",
            app: "0x10000",
          },
        }),
      };
    }
    if (url.includes("api.github.com")) {
      return {
        ok: true,
        json: async () => ({
          tag_name: "v1.0.0",
          assets: [
            {
              name: "firmware.bin",
              browser_download_url: "http://example.com/fw.bin",
            },
            {
              name: "bootloader.bin",
              browser_download_url: "http://example.com/bl.bin",
            },
          ],
        }),
      };
    }
  };

  try {
    const fakeRelease = {
      tag_name: "v1.0.0",
      assets: [
        {
          name: "firmware.bin",
          browser_download_url: "http://example.com/fw.bin",
        },
        {
          name: "bootloader.bin",
          browser_download_url: "http://example.com/bl.bin",
        },
      ],
    };
    const manifest = await fetchReleaseManifest("test/repo", fakeRelease, "");
    console.assert(manifest.name === "repo", "Manifest name should be 'repo'");
    console.assert(
      manifest.builds[0].chipFamily === "ESP32",
      "Default chipFamily should be 'ESP32'",
    );
    console.assert(
      manifest.builds[0].parts.length === 2,
      "Should have 2 parts",
    );
    console.assert(
      manifest.builds[0].parts[1].offset === 0x1000,
      "Default bootloader offset should be 0x1000 (4096)",
    );

    const s3Config = {
      githubRepos: {
        "test/s3-repo": {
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
    const s3Manifest = await fetchReleaseManifest(
      "test/s3-repo",
      fakeRelease,
      "",
      s3Config,
    );
    console.assert(
      s3Manifest.builds[0].chipFamily === "ESP32-S3",
      "S3 manifest chipFamily should be 'ESP32-S3'",
    );
    console.assert(
      s3Manifest.builds[0].parts[1].offset === 0,
      "S3 bootloader offset should be 0",
    );

    const fakeButton = document.createElement("esp-web-install-button");
    document.body.appendChild(fakeButton);
    const url = applyManifestToButton(manifest);
    console.assert(
      fakeButton.getAttribute("manifest") === url,
      "Manifest URL should be set",
    );

    console.log("✅ GitHub tests passed!");
  } catch (e) {
    console.error("❌ GitHub tests failed:", e);
  } finally {
    window.fetch = originalFetch;
  }
}
