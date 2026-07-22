import requests
from bs4 import BeautifulSoup


URL = "https://www.sec.gov/news/pressreleases"


def fetch_website():
    headers = {
        "User-Agent": "Mozilla/5.0"
    }

    try:
        response = requests.get(URL, headers=headers, timeout=10)

        print("=" * 50)
        print("Website Connection Successful")
        print("=" * 50)
        print(f"Status Code : {response.status_code}")
        print(f"Website URL : {URL}")
        print(f"HTML Length : {len(response.text)} characters")

        soup = BeautifulSoup(response.text, "lxml")

        print("\nFirst 10 Links Found\n")

        count = 1

        for link in soup.find_all("a"):

            text = link.get_text(strip=True)

            if text:

                print(f"{count}. {text}")

                count += 1

            if count == 11:
                break

    except Exception as e:

        print("Error:", e)


if __name__ == "__main__":
    fetch_website()