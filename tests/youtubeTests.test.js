const { Builder, By, until, Key } = require("selenium-webdriver");
const chrome = require("selenium-webdriver/chrome");

jest.setTimeout(300000); // 5 min max for all tests

describe("YouTube Robust Tests", () => {
  let driver;

  beforeAll(async () => {
    const options = new chrome.Options()
      .addArguments("--window-size=1920,1080")
      .addArguments("--mute-audio");

    driver = await new Builder()
      .forBrowser("chrome")
      .setChromeOptions(options)
      .build();
  });

  afterAll(async () => {
    if (driver) await driver.quit();
  });

  // Accept cookies if any banner appears
  const acceptCookiesIfPresent = async () => {
    const buttons = await driver.findElements(
      By.xpath("//button[contains(., 'Accept all') or contains(., 'I agree')]")
    );
    if (buttons.length) await buttons[0].click();
  };

  test("Search and log top 3 videos", async () => {
    await driver.get("https://www.youtube.com");
    await acceptCookiesIfPresent();

    const searchBox = await driver.wait(
      until.elementLocated(By.name("search_query")),
      15000
    );
    await searchBox.sendKeys("selenium tutorial", Key.RETURN);

    const titles = await driver.wait(
      until.elementsLocated(By.css("ytd-video-renderer a#video-title")),
      15000
    );

    const top3 = await Promise.all(
      titles.slice(0, 3).map((el) => el.getAttribute("title"))
    );
    console.log("🎯 Top 3 video titles:", top3);

    expect(top3.length).toBeGreaterThan(0);
  });

  test("Click first video and verify it plays", async () => {
    // Ensure search results are loaded
    const firstVideo = await driver.wait(
      until.elementLocated(By.css("ytd-video-renderer a#video-title")),
      15000
    );

    await driver.executeScript(
      "arguments[0].scrollIntoView(true);",
      firstVideo
    );
    await driver.sleep(500);
    await driver.executeScript("arguments[0].click();", firstVideo);

    const video = await driver.wait(
      until.elementLocated(By.css("video")),
      20000
    );
    await driver.executeScript(
      "arguments[0].muted = true; arguments[0].play();",
      video
    );

    await driver.wait(async () => {
      const state = await driver.executeScript(`
        const v = document.querySelector('video');
        return v ? { currentTime: v.currentTime, readyState: v.readyState } : null;
      `);
      return state && state.readyState >= 2 && state.currentTime > 0;
    }, 30000);

    console.log("✅ Video loaded and playing");
    expect(true).toBe(true);
  });

  test("Verify search box clears after refresh", async () => {
    await driver.get("https://www.youtube.com");
    const searchBox = await driver.wait(
      until.elementLocated(By.name("search_query")),
      10000
    );
    await searchBox.sendKeys("Jest Selenium");

    const initialValue = await searchBox.getAttribute("value");
    expect(initialValue).toBe("Jest Selenium");

    await driver.navigate().refresh();

    const refreshedBox = await driver.wait(
      until.elementLocated(By.name("search_query")),
      10000
    );
    const valueAfterRefresh = await refreshedBox.getAttribute("value");
    console.log(`🔍 Search box after refresh: "${valueAfterRefresh}"`);
    expect(valueAfterRefresh).toBe("");
  });

  test("Video player controls should exist", async () => {
    const controls = await driver.wait(
      until.elementsLocated(By.css(".ytp-chrome-controls")),
      15000
    );
    expect(controls.length).toBeGreaterThan(0);
    console.log("🎮 Video player controls are present");
  });

  test("Video playback progresses over time", async () => {
    // Navigate to a specific YouTube video (using YouTube's test pattern video)
    await driver.get("https://www.youtube.com/watch?v=9xwazD5SyVg");
    await acceptCookiesIfPresent();
    
    // Handle any dialogs that might appear
    try {
      // Handle age verification if it appears
      const ageButton = await driver.wait(
        until.elementLocated(By.xpath("//button[.//*[contains(., 'I agree') or contains(., 'Confirm') or contains(., 'I agree') or contains(., 'Continue')]]")),
        5000
      );
      if (ageButton) {
        await driver.wait(until.elementIsVisible(ageButton), 5000);
        await ageButton.click();
      }
    } catch (e) {
      console.log('No age verification dialog found');
    }

    // Wait for the video element using YouTube's specific selectors
    const video = await driver.wait(
      until.elementLocated(By.css('video.html5-main-video, video.video-stream, video')),
      20000,
      'Could not find video element on the page'
    );

    // Scroll the video into view
    await driver.executeScript('arguments[0].scrollIntoView({block: "center"});', video);
    
    // Wait for video to be visible and have non-zero dimensions
    await driver.wait(async () => {
      const isDisplayed = await video.isDisplayed();
      const rect = await driver.executeScript('return arguments[0].getBoundingClientRect()', video);
      return isDisplayed && rect.width > 0 && rect.height > 0;
    }, 15000, 'Video element is not properly displayed');

    // Wait for video to be ready
    await driver.wait(async () => {
      const readyState = await driver.executeScript('return arguments[0].readyState', video);
      return readyState > 0;
    }, 15000, 'Video did not load in time');

    // Mute and start playback
    await driver.executeScript('arguments[0].muted = true;', video);
    await driver.executeScript('arguments[0].play().catch(e => console.error(e));', video);

    // Verify video is playing
    let isPaused = await driver.executeScript('return arguments[0].paused;', video);
    if (isPaused) {
      // If still paused, try clicking the play button
      try {
        const playButton = await driver.wait(
          until.elementLocated(By.css('.ytp-play-button.ytp-button')),
          5000
        );
        if (playButton) {
          await playButton.click();
          // Update the paused state after clicking play
          isPaused = await driver.executeScript('return arguments[0].paused;', video);
        }
      } catch (e) {
        console.log('Could not find play button, continuing with test');
      }
    }

    // Get initial playback time
    const startTime = await driver.executeScript(
      "return arguments[0].currentTime",
      video
    );
    console.log(`▶️ Starting playback at: ${startTime} seconds`);

    // Wait for 5 seconds to allow video to play
    await driver.sleep(5000);

    // Get updated playback time
    const endTime = await driver.executeScript(
      "return arguments[0].currentTime",
      video
    );
    
    console.log(`⏩ Playback after 5s: ${endTime} seconds`);
    console.log(`📈 Time progressed by: ${(endTime - startTime).toFixed(2)} seconds`);

    // Verify video has progressed
    expect(endTime).toBeGreaterThan(startTime);
  });
});
