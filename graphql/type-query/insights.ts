const PERIOD_FIELDS = `
  views
  orders
  ticketOrders
  hotelOrders
  ticketsSold
  revenue
  ticketRevenue
  hotelRevenue
`;

const SEARCH_FIELDS = `
  term
  searches
  noResult
`;

export const GET_SHOP_INSIGHTS = `
query ShopInsights($days: Int!) {
  shopInsights(days: $days) {
    from
    to
    current {${PERIOD_FIELDS}}
    previous {${PERIOD_FIELDS}}
    daily {
      day
      views
      orders
      ticketRevenue
      hotelRevenue
    }
    products {
      productId
      name
      views
      orders
      revenue
      conversion
    }
    topSearches {${SEARCH_FIELDS}}
    missedSearches {${SEARCH_FIELDS}}
    payments {
      method
      started
      paid
      notPaid
      successRate
    }
  }
}
`;
