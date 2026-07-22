import requests

API_KEY = "YOUR_API_KEY"

URL = "https://www.python.org/"


params = {

    "q": "financial regulation",

    "language": "en",

    "sortBy": "publishedAt",

    "pageSize": 5,

    "apiKey": API_KEY

}


def fetch_news():

    try:

        response = requests.get(URL, params=params)

        print("=" * 50)

        print("News API Connected Successfully")

        print("=" * 50)

        print("Status Code:", response.status_code)

        data = response.json()

        print("Total Results:", data["totalResults"])

        print()

        for i, article in enumerate(data["articles"], 1):

            print(f"Article {i}")

            print("Title :", article["title"])

            print("Source:", article["source"]["name"])

            print("Date  :", article["publishedAt"])

            print("URL   :", article["url"])

            print("-" * 50)

    except Exception as e:

        print(e)


if __name__ == "__main__":

    fetch_news()