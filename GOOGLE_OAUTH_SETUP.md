# Google OAuth Setup Guide for SocialFlow

This guide will help you configure Google OAuth authentication for your SocialFlow application using Supabase Auth.

## Prerequisites

- Supabase project (already configured: `https://ljtuzwiokiupxnqxlkxk.supabase.co`)
- Google Cloud Console access
- Domain where your app will be hosted

## Step 1: Create Google OAuth Credentials

### 1.1 Go to Google Cloud Console
1. Visit [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google+ API (if not already enabled)

### 1.2 Configure OAuth Consent Screen
1. Go to **APIs & Services** > **OAuth consent screen**
2. Choose **External** user type (unless you have a Google Workspace)
3. Fill in the required information:
   - **App name**: SocialFlow
   - **User support email**: Your email
   - **App logo**: Optional
   - **App domain**: Your domain (e.g., `https://yourdomain.com`)
   - **Authorized domains**: Add your domain
   - **Developer contact**: Your email

### 1.3 Create OAuth 2.0 Credentials
1. Go to **APIs & Services** > **Credentials**
2. Click **Create Credentials** > **OAuth 2.0 Client IDs**
3. Choose **Web application**
4. Configure the settings:
   - **Name**: SocialFlow Web Client
   - **Authorized JavaScript origins**:
     - `http://localhost:5173` (for development)
     - `https://yourdomain.com` (for production)
   - **Authorized redirect URIs**:
     - `https://ljtuzwiokiupxnqxlkxk.supabase.co/auth/v1/callback`

5. Click **Create** and copy the **Client ID** and **Client Secret**

## Step 2: Configure Supabase Auth

### 2.1 Add Google Provider in Supabase Dashboard
1. Go to your [Supabase Dashboard](https://supabase.com/dashboard)
2. Navigate to **Authentication** > **Providers**
3. Find **Google** and click **Enable**
4. Enter your Google OAuth credentials:
   - **Client ID**: From Step 1.3
   - **Client Secret**: From Step 1.3
5. Click **Save**

### 2.2 Configure Redirect URLs
1. In the same **Providers** section, scroll to **Site URL**
2. Set your site URL:
   - Development: `http://localhost:5173`
   - Production: `https://yourdomain.com`
3. Add redirect URLs:
   - `http://localhost:5173/**` (for development)
   - `https://yourdomain.com/**` (for production)

## Step 3: Update Environment Variables

### 3.1 Local Development
Your `.env` file should already contain:
```env
VITE_SUPABASE_URL="https://ljtuzwiokiupxnqxlkxk.supabase.co"
VITE_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxqdHV6d2lva2l1cHhucXhsa3hrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUxMDYxMjQsImV4cCI6MjA3MDY4MjEyNH0.6ys_VDhZclexcpfETLDA84h2WYtLOe-YSSsMdnwXckY"
```

### 3.2 Production Environment
When deploying, ensure these environment variables are set in your hosting platform (Vercel, Netlify, etc.).

## Step 4: Test OAuth Flow

### 4.1 Start Development Server
```bash
npm run dev
```

### 4.2 Test Authentication
1. Navigate to `http://localhost:5173/login`
2. Click "Sign in with Google"
3. Complete the Google OAuth flow
4. Verify you're redirected to the dashboard

## Step 5: Troubleshooting

### Common Issues and Solutions

#### 1. "redirect_uri_mismatch" Error
**Problem**: The redirect URI doesn't match what's configured in Google Console.
**Solution**: 
- Ensure the Supabase callback URL is added to Google Console: `https://ljtuzwiokiupxnqxlkxk.supabase.co/auth/v1/callback`
- Check that your domain is correctly configured

#### 2. "access_denied" Error
**Problem**: User cancels OAuth or app not approved.
**Solution**: 
- Ensure OAuth consent screen is properly configured
- For development, you may need to add test users in Google Console

#### 3. "invalid_client" Error
**Problem**: Wrong Client ID or Client Secret.
**Solution**: 
- Double-check credentials in Supabase dashboard
- Ensure no extra spaces or characters

#### 4. User Profile Not Created
**Problem**: User signs in but profile isn't created.
**Solution**: 
- The enhanced AuthContext now automatically creates profiles
- Check Supabase logs for any database errors

### Debug Steps
1. **Check Browser Console**: Look for any JavaScript errors
2. **Check Supabase Auth Logs**: Go to Supabase Dashboard > Authentication > Users
3. **Verify Network Requests**: Use browser dev tools to check API calls
4. **Test with Different Browsers**: Some browsers block third-party cookies

## Step 6: Production Deployment

### 6.1 Update Google Console for Production
1. Add your production domain to **Authorized JavaScript origins**
2. Update **Authorized redirect URIs** with your production callback URL
3. Update OAuth consent screen with production domain

### 6.2 Update Supabase Settings
1. Update **Site URL** in Supabase to your production domain
2. Add production redirect URLs
3. Test OAuth flow on production

## Security Best Practices

1. **Environment Variables**: Never commit OAuth credentials to version control
2. **HTTPS Only**: Always use HTTPS in production
3. **Domain Verification**: Only add trusted domains to Google Console
4. **Regular Rotation**: Periodically rotate OAuth credentials
5. **Scope Limitation**: Only request necessary OAuth scopes

## Additional Features

### Email Templates
Customize email templates in Supabase Dashboard > Authentication > Templates:
- **Confirm signup**: Welcome email
- **Invite user**: Team invitations
- **Magic link**: Passwordless login
- **Change email address**: Email change confirmation
- **Reset password**: Password reset

### Database Triggers
The `profiles` table should have triggers to automatically create user profiles:
```sql
-- This should already be set up in your Supabase project
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, first_name, last_name, avatar_url)
  VALUES (
    new.id,
    new.raw_user_meta_data->>'first_name',
    new.raw_user_meta_data->>'last_name',
    new.raw_user_meta_data->>'avatar_url'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
```

## Testing Checklist

- [ ] Google OAuth credentials created and configured
- [ ] Supabase Auth provider enabled with correct credentials
- [ ] Redirect URLs configured in both Google Console and Supabase
- [ ] Environment variables set correctly
- [ ] OAuth flow works in development
- [ ] User profile created automatically after login
- [ ] Error handling works for failed authentication
- [ ] Logout functionality works correctly
- [ ] Session persistence across browser refreshes
- [ ] OAuth flow works in production (if deployed)

## Support

If you encounter issues:
1. Check the [Supabase Auth documentation](https://supabase.com/docs/guides/auth)
2. Review [Google OAuth 2.0 documentation](https://developers.google.com/identity/protocols/oauth2)
3. Check this project's GitHub issues for similar problems
4. Contact the development team

---

**Note**: This setup enables Google OAuth for your SocialFlow application. Users can now sign in with their Google accounts, and their profiles will be automatically created in your Supabase database.
