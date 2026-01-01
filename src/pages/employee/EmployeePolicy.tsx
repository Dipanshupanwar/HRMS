

function EmployeePolicy() {
  return (
    <div className="container my-5">
      <h1 className="text-center mb-4">Privacy Policy</h1>
      <p className="text-muted text-center">
        Last updated: {new Date().toLocaleDateString()}
      </p>

      <div className="card shadow-sm p-4">
        <p>
          At <strong>Dip Notes</strong>, we value your privacy and are committed
          to protecting your personal data. This Privacy Policy explains how we
          collect, use, and safeguard your information when you use our website.
        </p>

        <h4 className="mt-4">1. Information We Collect</h4>
        <ul>
          <li>
            <strong>Personal Information:</strong> Name, email address, or any
            details you provide when contacting us.
          </li>
          <li>
            <strong>Usage Data:</strong> Pages you visit, time spent on our
            website, and browser/device information for analytics purposes.
          </li>
        </ul>

        <h4 className="mt-4">2. How We Use Your Information</h4>
        <p>We use the information we collect to:</p>
        <ul>
          <li>Provide you with notes, MST papers, and academic resources.</li>
          <li>Improve website performance and user experience.</li>
          <li>Respond to inquiries and support requests.</li>
        </ul>

        <h4 className="mt-4">3. Cookies</h4>
        <p>
          We may use cookies to enhance your browsing experience. Cookies help
          us analyze site traffic and remember your preferences. You can disable
          cookies in your browser settings.
        </p>

        <h4 className="mt-4">4. Sharing of Information</h4>
        <p>
          We do not sell, rent, or trade your personal information. Your data is
          only shared with trusted services required to operate our website (e.g.
          analytics tools).
        </p>

        <h4 className="mt-4">5. Data Security</h4>
        <p>
          We take appropriate measures to protect your information from
          unauthorized access, alteration, or disclosure. However, no method of
          transmission over the internet is 100% secure.
        </p>

        <h4 className="mt-4">6. Your Rights</h4>
        <p>
          You may request to view, update, or delete your personal information
          by contacting us.
        </p>

        <h4 className="mt-4">7. Changes to This Policy</h4>
        <p>
          We may update this Privacy Policy from time to time. Any changes will
          be posted here with an updated date.
        </p>

        <h4 className="mt-4">8. Contact Us</h4>
        <p>
          If you have any questions about this Privacy Policy, please contact us
          at: <a href="mailto:contact@dipnotes.com">contact@dipnotes.com</a>
        </p>
      </div>
    </div>
  );
}

export default EmployeePolicy;
