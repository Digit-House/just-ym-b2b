const PERIOD_FIELDS = `
  views
  orders
  ticketOrders
  hotelOrders
  ticketsSold
  revenue
  ticketRevenue
  hotelRevenue
  profit
`;

const SEARCH_FIELDS = `
  term
  searches
  noResult
`;

export const GET_SHOP_INSIGHTS = `
query ShopInsights($from: String, $to: String, $lifetime: Boolean) {
  shopInsights(from: $from, to: $to, lifetime: $lifetime) {
    from
    to
    steps { step visits }
    stepsSince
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
    countries { country views orders revenue }
    places { country city lat lng views orders revenue }
    devices { device views orders }
    destinations { city country tickets revenue }
    customers { newCustomers returningCustomers }
    leadTimes { bucket orders }
    resellers { orders ticketsSold revenue profit }
  }
}
`;

export const GET_SHOP_TRAFFIC = `
query ShopTraffic($from: String, $to: String, $lifetime: Boolean) {
  shopTraffic(from: $from, to: $to, lifetime: $lifetime) {
    status
    visitors
    sessions
    channels { name visitors }
    referrers { name visitors }
    steps { step visitors }
  }
}
`;

const SALES_FIELDS = `
  orders
  ticketOrders
  hotelOrders
  ticketsSold
  amount
`;

export const GET_MY_SALES = `
query MySales($from: String, $to: String, $lifetime: Boolean) {
  mySales(from: $from, to: $to, lifetime: $lifetime) {
    from
    to
    current {${SALES_FIELDS}}
    previous {${SALES_FIELDS}}
    daily { day orders amount }
    products { productId name tickets amount }
  }
}
`;
