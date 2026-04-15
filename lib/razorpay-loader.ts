/**
 * Utility to safely load the Razorpay Checkout script.
 * Handles duplicate loading and timeout scenarios.
 */
export const loadRazorpayScript = (): Promise<boolean> => {
  return new Promise((resolve) => {
    // Check if script already exists
    if ((window as any).Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement('script');
    script.src = '/razorpay.js';
    script.id = 'razorpay-checkout-js-loader';
    script.async = true;

    script.onload = () => {
      console.log('Razorpay SDK loaded successfully');
      resolve(true);
    };

    script.onerror = () => {
      console.error('Razorpay SDK failed to load');
      resolve(false);
    };

    // Add a timeout fallback
    setTimeout(() => {
      if (!(window as any).Razorpay) {
        console.warn('Razorpay SDK load timeout');
        resolve(false);
      }
    }, 10000);

    document.body.appendChild(script);
  });
};
