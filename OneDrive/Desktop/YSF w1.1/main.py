from website_connection import fetch_website
from news_fetcher import fetch_news


while True:

    print("\nPROJECT CADENCE - WEEK 1")

    print("1. Connect to Website")

    print("2. Connect to News API")

    print("3. Exit")

    choice = input("\nEnter choice: ")

    if choice == "1":

        fetch_website()

    elif choice == "2":

        fetch_news()

    elif choice == "3":

        print("Goodbye!")

        break

    else:

        print("Invalid Choice")