const axios = require('axios');

// Pull credentials from Render's Environment Variables
const APP_ID = process.env.META_APP_ID;
const APP_SECRET = process.env.META_APP_SECRET;
const REDIRECT_URI = process.env.META_REDIRECT_URI; 

exports.instagramLogin = (req, res) => {
  const extensionId = req.query.extId;
  
  if (!extensionId) {
    return res.status(400).send("Error: Missing Chrome Extension ID.");
  }
  
  // Construct the Meta OAuth URL
  const authUrl = `https://www.facebook.com/v19.0/dialog/oauth?client_id=${APP_ID}&redirect_uri=${REDIRECT_URI}&state=${extensionId}&response_type=code&scope=instagram_basic,instagram_content_publish,pages_show_list,pages_read_engagement`;
  
  res.redirect(authUrl);
};

exports.instagramCallback = async (req, res) => {
  const code = req.query.code;
  const extensionId = req.query.state; 

  if (!code) {
    return res.status(400).send("Authorization failed: No code provided by Meta.");
  }

  try {
    // 1. Exchange the authorization code for a short-lived Access Token
    const tokenRes = await axios.get(`https://graph.facebook.com/v19.0/oauth/access_token`, {
      params: {
        client_id: APP_ID,
        redirect_uri: REDIRECT_URI,
        client_secret: APP_SECRET,
        code: code
      }
    });
    
    const accessToken = tokenRes.data.access_token;

    // 2. Fetch the user's Facebook Pages and connected Instagram Business/Creator Account
    const pagesRes = await axios.get(`https://graph.facebook.com/v19.0/me/accounts`, {
      params: {
        fields: 'instagram_business_account',
        access_token: accessToken
      }
    });

    // 3. Find the exact Instagram User ID from the connected pages
    const pageWithIg = pagesRes.data.data.find(page => page.instagram_business_account);
    const igUserId = pageWithIg?.instagram_business_account?.id;

    if (!igUserId) {
      return res.status(404).send("No Instagram Professional/Creator account found linked to this Facebook profile.");
    }

    // 4. Build the custom Chromium redirect URL to pass data securely back to the extension
    const chromeRedirectUrl = `https://${extensionId}.chromiumapp.org/?token=${accessToken}&igId=${igUserId}`;
    
    res.redirect(chromeRedirectUrl);

  } catch (error) {
    console.error("Meta OAuth Error:", error.response?.data || error.message);
    res.status(500).send("Internal Server Error during Instagram Authentication.");
  }
};