export const GET_HOTEL_MARKUP_SETTING = `
query HotelMarkupSetting {
  hotelMarkupSetting {
    percent
    floorThb
    updatedAt
  }
}
`;

export const UPDATE_HOTEL_MARKUP_SETTING = `
mutation UpdateHotelMarkupSetting($input: UpdateHotelMarkupSettingInput!, $stepUpCode: String) {
  updateHotelMarkupSetting(input: $input, stepUpCode: $stepUpCode) {
    percent
    floorThb
    updatedAt
  }
}
`;
