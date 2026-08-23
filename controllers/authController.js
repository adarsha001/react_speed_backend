const axios = require('axios');

// Pull credentials from Render's Environment Variables
const APP_ID = process.env.META_APP_ID;
const APP_SECRET = process.env.META_APP_SECRET;

// Note: instagramLogin is no longer needed because the extension opens the popup directly!

exports.instagramCallback = async (req, res) => {
  // 1. Grab the code and the dynamic redirectUri sent from the frontend fetch()
  const code = req.query.code;
  const redirectUri = req.query.redirectUri; 

  if (!code || !redirectUri) {
    return res.status(400).json({ error: "Missing authorization code or redirect URI." });
  }

  try {
    // 2. Exchange the authorization code for a short-lived Access Token
    const tokenRes = await axios.get(`https://graph.facebook.com/v19.0/oauth/access_token`, {
      params: {
        client_id: APP_ID,
        client_secret: APP_SECRET,
        redirect_uri: redirectUri, // Must exactly match the URL the extension sent
        code: code
      }
    });
    
    const accessToken = tokenRes.data.access_token;

    // 3. Fetch the user's Facebook Pages and connected Instagram Business/Creator Account
    const pagesRes = await axios.get(`https://graph.facebook.com/v19.0/me/accounts`, {
      params: {
        fields: 'instagram_business_account',
        access_token: accessToken
      }
    });

    // 4. Find the exact Instagram User ID from the connected pages
    const pageWithIg = pagesRes.data.data.find(page => page.instagram_business_account);
    const igUserId = pageWithIg?.instagram_business_account?.id;

    if (!igUserId) {
      return res.status(404).json({ error: "No Instagram Professional/Creator account found linked to this Facebook profile." });
    }

    // 5. Send the token and ID back to the extension as JSON! No redirects!
    return res.status(200).json({
      success: true,
      accessToken: accessToken,
      igId: igUserId
    });

  } catch (error) {
    console.error("Meta OAuth Error:", error.response?.data || error.message);
    return res.status(500).json({ 
      error: "Internal Server Error during Instagram Authentication.",
      details: error.response?.data || error.message
    });
  }
};