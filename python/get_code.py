"""Rent a number from Mane SMS, wait for the SMS code, then finish (or cancel for a refund).

Usage: MANESMS_API_KEY=... python get_code.py --service tg --country US [--wait 600]
"""
import argparse
import os
import sys
import time

import requests

API = "https://manesms.com/stubs/handler_api.php"
KEY = os.environ.get("MANESMS_API_KEY") or sys.exit("Set MANESMS_API_KEY first.")


def call(**params) -> str:
    r = requests.get(API, params={**params, "api_key": KEY}, timeout=30)
    r.raise_for_status()
    return r.text.strip()


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--service", required=True, help="service code from getServicesList, e.g. tg")
    p.add_argument("--country", required=True, help="ISO code (US) or SMS-Activate numeric id (187)")
    p.add_argument("--wait", type=int, default=600, help="seconds to wait for the code")
    args = p.parse_args()

    print("Balance:", call(action="getBalance"))
    answer = call(action="getNumber", service=args.service, country=args.country)
    if not answer.startswith("ACCESS_NUMBER"):
        sys.exit(f"Could not rent a number: {answer}")  # NO_NUMBERS, NO_BALANCE, BAD_KEY, ...
    _, activation_id, phone = answer.split(":")
    print(f"Use this number: +{phone} (activation {activation_id})")

    deadline = time.time() + args.wait
    while time.time() < deadline:
        status = call(action="getStatus", id=activation_id)
        if status.startswith("STATUS_OK"):
            print("Code:", status.split(":", 1)[1])
            print("Finish:", call(action="setStatus", id=activation_id, status=6))
            return
        if status == "STATUS_CANCEL":
            sys.exit("Expired: refunded to your balance.")
        time.sleep(5)

    print("No code in time, cancelling for a refund:", call(action="setStatus", id=activation_id, status=8))


if __name__ == "__main__":
    main()
