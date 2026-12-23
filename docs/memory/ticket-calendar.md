# Ticket Calendar

## Rules

- DatePicker must set endMonth; without it the dropdown stops at 31 December (#react-day-picker-end-month)

## react-day-picker dropdown stops at 31 December

_Fix_

With `captionLayout="dropdown"`, react-day-picker stops at 31 December of the current year unless `endMonth` is set. DatePicker sets `endMonth` to one year after firstDay (src: pages/web/ticket/detail/_components/DatePicker.tsx:68-70, 2026-12-23). Keep it when editing the calendar.
