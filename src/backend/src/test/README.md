# How to run the tests

## 1. Open a terminal in the right folder

Go to **`src/backend`**, the folder that has `pom.xml` and `mvnw` in it.

## 2. Run the tests

**Git Bash:**

```bash
./mvnw test -Dtest="RestaurantOrderTest,OrderItemTest,OrderServiceCreateTest"
```

**PowerShell:**

```powershell
.\mvnw test "-Dtest=RestaurantOrderTest,OrderItemTest,OrderServiceCreateTest"
```

Want to run only your own test? Put your class name after `-Dtest=`:

```bash
./mvnw test -Dtest="MyNewTest"
```

## 3. Check the result

It worked if you see:

```
Tests run: 15, Failures: 0, Errors: 0
BUILD SUCCESS
```

If something failed, read the line that says what went wrong, for example:

```
expected: <409> but was: <404>
```

This means the test expected 409, but the code gave 404.

You can **ignore** warnings about `Mockito`, `Java agent` or `Sharing`. They are harmless.

## Where are the tests?

All the test files are in:

```
src/test/java/dk/aau/ppsh/backend/order/
```

Put your new test file in the **same folder**. The first line of the file must be:

```java
package dk.aau.ppsh.backend.order;
```

## Making test objects

Use `TestData` to make the things you need:

```java
TestData.waiter(2)                      // a waiter with id 2
TestData.table(3)                       // table number 3
TestData.pizza(7)                       // a pizza with id 7
TestData.openOrder(1, table, waiter)    // an open order
TestData.line(10, order, pizza, 1, null)// a dish on the order
```

Look at `OrderServiceCreateTest.java` for a full example you can copy.