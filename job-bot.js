// Job Application Automation Bot
// Install dependencies: npm install puppeteer dotenv

const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

// Configuration
const CONFIG = {
  // Your profile information
  profile: {
    name: "Kushall Jain",
    email: "canaby007@gmail.com",
    phone: "+919990079764",
    location: "Delhi, Delhi",
    resumePath: "https://github.com/kushallj/resume",
    
    linkedinUrl: "https://linkedin.com/in/yourprofile",
    portfolioUrl: "https://yourportfolio.com",
    yearsOfExperience: "3",
    currentCompany: "Current Company Name",
    currentTitle: "Current Job Title"
  },
  
  // Job search preferences
  search: {
    keywords: "Software Engineer",
    location: "Remote",
    jobType: "Full-time", // Full-time, Part-time, Contract, Internship
    experienceLevel: "Mid-Level", // Entry Level, Mid-Level, Senior
    remote: true
  },
  
  // Automation settings
  settings: {
    maxApplications: 10, // Maximum applications per session
    delayBetweenActions: 2000, // Milliseconds between actions
    delayBetweenApplications: 5000, // Milliseconds between applications
    headless: false, // Set to true to run without UI
    screenshotOnError: true
  }
};

class JobApplicationBot {
  constructor(config) {
    this.config = config;
    this.browser = null;
    this.page = null;
    this.applicationsSubmitted = 0;
    this.applicationLog = [];
  }

  async init() {
    console.log('🚀 Starting Job Application Bot...\n');
    
    this.browser = await puppeteer.launch({
      headless: this.config.settings.headless,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      defaultViewport: { width: 1280, height: 800 }
    });
    
    this.page = await this.browser.newPage();
    
    // Set user agent to avoid detection
    await this.page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    );
  }

  async delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async typeWithDelay(selector, text) {
    await this.page.waitForSelector(selector);
    await this.page.click(selector);
    await this.delay(500);
    await this.page.type(selector, text, { delay: 100 });
  }

  async takeScreenshot(name) {
    if (this.config.settings.screenshotOnError) {
      const filename = `screenshot_${name}_${Date.now()}.png`;
      await this.page.screenshot({ path: filename, fullPage: true });
      console.log(`📸 Screenshot saved: ${filename}`);
    }
  }

  // LinkedIn Easy Apply Automation
  async applyLinkedIn() {
    console.log('\n📘 Starting LinkedIn job search...');
    
    try {
      // Navigate to LinkedIn Jobs
      await this.page.goto('https://www.linkedin.com/jobs/search/', {
        waitUntil: 'networkidle2'
      });

      // Check if logged in
      const isLoggedIn = await this.page.$('nav.global-nav') !== null;
      
      if (!isLoggedIn) {
        console.log('⚠️  Please log in to LinkedIn manually...');
        await this.delay(30000); // Wait 30 seconds for manual login
      }

      // Search for jobs
      const searchKeywords = this.config.search.keywords;
      const searchLocation = this.config.search.location;
      
      await this.page.goto(
        `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(searchKeywords)}&location=${encodeURIComponent(searchLocation)}&f_AL=true`,
        { waitUntil: 'networkidle2' }
      );

      console.log(`🔍 Searching for: ${searchKeywords} in ${searchLocation}`);
      await this.delay(this.config.settings.delayBetweenActions);

      // Get job listings
      const jobCards = await this.page.$$('li.jobs-search-results__list-item');
      console.log(`✅ Found ${jobCards.length} job listings\n`);

      for (let i = 0; i < Math.min(jobCards.length, this.config.settings.maxApplications); i++) {
        if (this.applicationsSubmitted >= this.config.settings.maxApplications) {
          console.log('✋ Maximum applications reached');
          break;
        }

        try {
          await jobCards[i].click();
          await this.delay(this.config.settings.delayBetweenActions);

          // Get job details
          const jobTitle = await this.page.$eval(
            '.job-details-jobs-unified-top-card__job-title h1',
            el => el.textContent.trim()
          ).catch(() => 'Unknown Title');

          const companyName = await this.page.$eval(
            '.job-details-jobs-unified-top-card__company-name a',
            el => el.textContent.trim()
          ).catch(() => 'Unknown Company');

          console.log(`\n📋 Job ${i + 1}: ${jobTitle} at ${companyName}`);

          // Check for Easy Apply button
          const easyApplyButton = await this.page.$('button.jobs-apply-button');
          
          if (!easyApplyButton) {
            console.log('⏭️  No Easy Apply available, skipping...');
            continue;
          }

          await easyApplyButton.click();
          await this.delay(2000);

          // Handle Easy Apply modal
          await this.handleLinkedInEasyApplyForm();

          this.applicationsSubmitted++;
          this.applicationLog.push({
            platform: 'LinkedIn',
            title: jobTitle,
            company: companyName,
            timestamp: new Date().toISOString(),
            status: 'submitted'
          });

          console.log('✅ Application submitted successfully!');
          await this.delay(this.config.settings.delayBetweenApplications);

        } catch (error) {
          console.log(`❌ Error applying to job ${i + 1}:`, error.message);
          await this.takeScreenshot(`linkedin_error_${i}`);
        }
      }

    } catch (error) {
      console.log('❌ LinkedIn automation error:', error.message);
      await this.takeScreenshot('linkedin_main_error');
    }
  }

  async handleLinkedInEasyApplyForm() {
    // This handles the LinkedIn Easy Apply multi-step form
    let currentStep = 1;
    const maxSteps = 5;

    while (currentStep <= maxSteps) {
      await this.delay(1500);

      // Fill in any text inputs on the current step
      const inputs = await this.page.$$('input[type="text"], input[type="email"], input[type="tel"]');
      
      for (const input of inputs) {
        const label = await this.page.evaluate(el => {
          const labelEl = document.querySelector(`label[for="${el.id}"]`);
          return labelEl ? labelEl.textContent.toLowerCase() : '';
        }, input);

        const value = await input.evaluate(el => el.value);
        
        if (!value) {
          if (label.includes('phone')) {
            await input.type(this.config.profile.phone);
          } else if (label.includes('email')) {
            await input.type(this.config.profile.email);
          }
        }
      }

      // Handle file uploads (resume)
      const uploadInput = await this.page.$('input[type="file"]');
      if (uploadInput && this.config.profile.resumePath) {
        const resumePath = path.resolve(this.config.profile.resumePath);
        if (fs.existsSync(resumePath)) {
          await uploadInput.uploadFile(resumePath);
          await this.delay(2000);
        }
      }

      // Check for next/submit button
      const nextButton = await this.page.$('button[aria-label="Continue to next step"]');
      const reviewButton = await this.page.$('button[aria-label="Review your application"]');
      const submitButton = await this.page.$('button[aria-label="Submit application"]');

      if (submitButton) {
        await submitButton.click();
        await this.delay(2000);
        break;
      } else if (reviewButton) {
        await reviewButton.click();
        await this.delay(2000);
        currentStep++;
      } else if (nextButton) {
        await nextButton.click();
        await this.delay(2000);
        currentStep++;
      } else {
        break;
      }
    }
  }

  // Indeed Quick Apply Automation
  async applyIndeed() {
    console.log('\n💼 Starting Indeed job search...');
    
    try {
      const searchUrl = `https://www.indeed.com/jobs?q=${encodeURIComponent(this.config.search.keywords)}&l=${encodeURIComponent(this.config.search.location)}&sc=0kf%3Aattr%28DSQF7%29%3B`;
      
      await this.page.goto(searchUrl, { waitUntil: 'networkidle2' });
      await this.delay(this.config.settings.delayBetweenActions);

      const jobCards = await this.page.$$('.job_seen_beacon');
      console.log(`✅ Found ${jobCards.length} job listings\n`);

      for (let i = 0; i < Math.min(jobCards.length, this.config.settings.maxApplications - this.applicationsSubmitted); i++) {
        try {
          await jobCards[i].click();
          await this.delay(this.config.settings.delayBetweenActions);

          const jobTitle = await this.page.$eval('.jobsearch-JobInfoHeader-title', el => el.textContent.trim()).catch(() => 'Unknown');
          const companyName = await this.page.$eval('[data-testid="inlineHeader-companyName"]', el => el.textContent.trim()).catch(() => 'Unknown');

          console.log(`\n📋 Job ${i + 1}: ${jobTitle} at ${companyName}`);

          // Check for "Easily apply" button
          const applyButton = await this.page.$('button[id*="indeedApplyButton"]');
          
          if (applyButton) {
            await applyButton.click();
            await this.delay(3000);

            // Handle Indeed application form (simplified)
            await this.handleIndeedApplicationForm();

            this.applicationsSubmitted++;
            this.applicationLog.push({
              platform: 'Indeed',
              title: jobTitle,
              company: companyName,
              timestamp: new Date().toISOString(),
              status: 'submitted'
            });

            console.log('✅ Application submitted successfully!');
          } else {
            console.log('⏭️  No quick apply available, skipping...');
          }

          await this.delay(this.config.settings.delayBetweenApplications);

        } catch (error) {
          console.log(`❌ Error applying to job ${i + 1}:`, error.message);
          await this.takeScreenshot(`indeed_error_${i}`);
        }
      }

    } catch (error) {
      console.log('❌ Indeed automation error:', error.message);
      await this.takeScreenshot('indeed_main_error');
    }
  }

  async handleIndeedApplicationForm() {
    // Simplified Indeed form handler
    await this.delay(2000);
    
    // Fill resume if needed
    const resumeInput = await this.page.$('input[type="file"][accept*="pdf"]');
    if (resumeInput && this.config.profile.resumePath) {
      const resumePath = path.resolve(this.config.profile.resumePath);
      if (fs.existsSync(resumePath)) {
        await resumeInput.uploadFile(resumePath);
        await this.delay(2000);
      }
    }

    // Click continue/submit buttons
    const continueButton = await this.page.$('button[type="submit"]');
    if (continueButton) {
      await continueButton.click();
      await this.delay(2000);
    }
  }

  async saveApplicationLog() {
    const logData = {
      session: new Date().toISOString(),
      totalApplications: this.applicationsSubmitted,
      applications: this.applicationLog
    };

    const filename = `application_log_${Date.now()}.json`;
    fs.writeFileSync(filename, JSON.stringify(logData, null, 2));
    console.log(`\n📝 Application log saved: ${filename}`);
  }

  async run() {
    try {
      await this.init();
      
      // Run LinkedIn automation
      await this.applyLinkedIn();
      
      // Run Indeed automation (if needed)
      // await this.applyIndeed();
      
      await this.saveApplicationLog();
      
      console.log('\n✨ Automation completed!');
      console.log(`📊 Total applications submitted: ${this.applicationsSubmitted}`);
      
    } catch (error) {
      console.error('❌ Fatal error:', error);
      await this.takeScreenshot('fatal_error');
    } finally {
      if (this.browser) {
        await this.delay(5000); // Wait before closing to see results
        await this.browser.close();
      }
    }
  }
}

// Run the bot
const bot = new JobApplicationBot(CONFIG);
bot.run();