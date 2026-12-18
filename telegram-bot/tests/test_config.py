import os
import unittest
from unittest.mock import patch

from forma.config import ROOT, Settings, load_token


@patch("forma.config.load_dotenv")
class SettingsTests(unittest.TestCase):
    @patch.dict(os.environ, {}, clear=True)
    def test_require_token(self, _):
        with self.assertRaisesRegex(ValueError, "BOT_TOKEN"):
            load_token()

    @patch.dict(os.environ, {"BOT_TOKEN": "123:offline"}, clear=True)
    def test_require_admin(self, _):
        self.assertEqual(load_token(), os.environ["BOT_TOKEN"])
        for value in ("", "0", "-1", "@owner", "9" * 17):
            os.environ["ADMIN_ID"] = value
            with self.assertRaisesRegex(ValueError, "ADMIN_ID"):
                Settings.load()

    @patch.dict(os.environ, {"BOT_TOKEN": "123:offline", "ADMIN_ID": "99"}, clear=True)
    def test_safe_defaults(self, _):
        settings = Settings.load()
        self.assertEqual(settings.admin_id, 99)
        self.assertEqual(settings.db_path, ROOT / "data/forma.sqlite3")
        self.assertNotIn(settings.token, repr(settings))
