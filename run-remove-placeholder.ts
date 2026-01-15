import { removePlaceholderAccounts } from "./server/db.ts";

(async () => {
  try {
    await removePlaceholderAccounts();
    console.log("Placeholder accounts removed successfully.");
  } catch (error) {
    console.error("Error removing placeholder accounts:", error);
  }
})();