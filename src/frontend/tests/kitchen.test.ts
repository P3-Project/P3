import { describe, it, expect } from "vitest";
import { groupIntoTickets, type KitchenItem } from "@/features/kitchen/kitchen";

// Builds a dish for the kitchen queue. Only the order and the table matter for these tests
function dish(orderItemId: number, orderId: number, tableNumber: number): KitchenItem {
  return {
    orderItemId,
    orderId,
    tableNumber,
    name: "Margherita",
    station: "PIZZA",
    quantity: 1,
    note: null,
    sentAt: "2026-11-29T18:00:00Z",
  };
}

describe("groupIntoTickets", () => {
  it("puts dishes from the same order on one ticket", () => {
    // Arrange: order 1 (table 3) has two dishes, order 2 (table 5) has one
    const dishes = [dish(10, 1, 3), dish(11, 2, 5), dish(12, 1, 3)];

    // Act
    const tickets = groupIntoTickets(dishes);

    // Assert
    expect(tickets).toHaveLength(2);
    expect(tickets[0].items).toHaveLength(2);
  });

  it("keeps the table number on the ticket", () => {
    const tickets = groupIntoTickets([dish(10, 1, 3)]);

    expect(tickets[0].tableNumber).toBe(3);
  });

  it("puts the ticket with the oldest dish first", () => {
    // The list is sorted oldest first, so order 7 has waited longer than order 4
    const dishes = [dish(1, 7, 2), dish(2, 4, 9), dish(3, 7, 2)];

    const tickets = groupIntoTickets(dishes);

    expect(tickets.map((ticket) => ticket.orderId)).toEqual([7, 4]);
  });

  it("returns an empty list when there are no dishes", () => {
    expect(groupIntoTickets([])).toEqual([]);
  });
});