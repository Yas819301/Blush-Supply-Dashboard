import { useState } from "react";
import { AppLayout } from "@/components/layout";
import { useGetOrdersReport, getGetOrdersReportQueryKey, useGetInventoryReport, getGetInventoryReportQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

export default function Reports() {
  const { data: ordersReport, isLoading: ordersLoading } = useGetOrdersReport({ query: { queryKey: getGetOrdersReportQueryKey() } });
  const { data: inventoryReport, isLoading: inventoryLoading } = useGetInventoryReport({ query: { queryKey: getGetInventoryReportQueryKey() } });

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-serif font-bold text-foreground tracking-tight">Reports</h2>
          <p className="text-muted-foreground mt-1">Analytics and summaries for your business.</p>
        </div>

        <Tabs defaultValue="orders" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="orders">Orders Report</TabsTrigger>
            <TabsTrigger value="inventory">Inventory Report</TabsTrigger>
          </TabsList>
          
          <TabsContent value="orders" className="space-y-6 mt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total Orders</CardTitle></CardHeader>
                <CardContent><div className="text-2xl font-bold">{ordersReport?.summary.totalOrders || 0}</div></CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total Amount</CardTitle></CardHeader>
                <CardContent><div className="text-2xl font-bold text-primary">${(ordersReport?.summary.totalAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div></CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Average Order Value</CardTitle></CardHeader>
                <CardContent><div className="text-2xl font-bold">${(ordersReport?.summary.averageAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div></CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader><CardTitle>Recent Orders</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Order #</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Supplier</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ordersLoading ? (
                      <TableRow><TableCell colSpan={5} className="text-center py-4">Loading...</TableCell></TableRow>
                    ) : ordersReport?.orders.length === 0 ? (
                      <TableRow><TableCell colSpan={5} className="text-center py-4">No orders found.</TableCell></TableRow>
                    ) : (
                      ordersReport?.orders.slice(0, 10).map((order) => (
                        <TableRow key={order.id}>
                          <TableCell className="font-medium text-primary">{order.orderNumber}</TableCell>
                          <TableCell>{new Date(order.createdAt).toLocaleDateString()}</TableCell>
                          <TableCell>{order.supplierName}</TableCell>
                          <TableCell>
                            <Badge variant={order.status === 'delivered' ? 'default' : order.status === 'cancelled' ? 'destructive' : 'secondary'} className="capitalize font-normal px-2 py-0.5">
                              {order.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">${order.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="inventory" className="space-y-6 mt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total Items</CardTitle></CardHeader>
                <CardContent><div className="text-2xl font-bold">{inventoryReport?.summary.totalItems || 0}</div></CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Inventory Value</CardTitle></CardHeader>
                <CardContent><div className="text-2xl font-bold text-primary">${(inventoryReport?.summary.totalValue || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div></CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Low Stock Items</CardTitle></CardHeader>
                <CardContent><div className="text-2xl font-bold text-destructive">{inventoryReport?.summary.lowStockCount || 0}</div></CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader><CardTitle>Inventory Valuation</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Total Value</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {inventoryLoading ? (
                      <TableRow><TableCell colSpan={5} className="text-center py-4">Loading...</TableCell></TableRow>
                    ) : inventoryReport?.items.length === 0 ? (
                      <TableRow><TableCell colSpan={5} className="text-center py-4">No items found.</TableCell></TableRow>
                    ) : (
                      inventoryReport?.items.slice(0, 10).map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">{item.name}</TableCell>
                          <TableCell className="text-muted-foreground">{item.sku}</TableCell>
                          <TableCell>{item.category}</TableCell>
                          <TableCell className="text-right">{item.quantity}</TableCell>
                          <TableCell className="text-right">${(item.quantity * item.unitPrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}